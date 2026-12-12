import { jsPDF } from "jspdf";
import type { ChatId, ChatMessage, Flashcard, MockExam } from "../types/study";
import { formatSavedDateTime } from "./studyLogic";

function sanitizeForPdf(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[•▪◦]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/—|–/g, "-")
    .replace(/[^\x20-\x7E\n\r]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function slugifyFileName(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "study-guide";
}

interface PdfWriter {
  doc: jsPDF;
  y: number;
  pageWidth: number;
  pageHeight: number;
  margin: number;
  maxWidth: number;
  ensureSpace: (neededHeight: number) => void;
  addWrappedText: (
    text: string,
    opts?: {
      fontSize?: number;
      bold?: boolean;
      color?: [number, number, number];
      indent?: number;
      lineHeight?: number;
      gapAfter?: number;
    }
  ) => void;
  addHeader: (title: string, subtitle: string) => void;
}

function createPdfWriter(headerTitle: string, headerSubtitle: string): PdfWriter {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;

  const writer: PdfWriter = {
    doc,
    y: margin,
    pageWidth,
    pageHeight,
    margin,
    maxWidth,
    ensureSpace(neededHeight: number) {
      if (writer.y + neededHeight > pageHeight - margin - 24) {
        doc.addPage();
        writer.y = margin;
      }
    },
    addWrappedText(text, opts = {}) {
      const {
        fontSize = 10.5,
        bold = false,
        color = [17, 27, 33],
        indent = 0,
        lineHeight = fontSize * 1.42,
        gapAfter = 6,
      } = opts;
      const clean = sanitizeForPdf(text);
      if (!clean) return;

      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(fontSize);
      doc.setTextColor(color[0], color[1], color[2]);

      const lines = doc.splitTextToSize(clean, maxWidth - indent) as string[];
      for (const line of lines) {
        writer.ensureSpace(lineHeight);
        doc.text(line, margin + indent, writer.y);
        writer.y += lineHeight;
      }
      writer.y += gapAfter;
    },
    addHeader(title: string, subtitle: string) {
      doc.setFillColor(0, 128, 105);
      doc.rect(0, 0, pageWidth, 72, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.text(sanitizeForPdf(title), margin, 32);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(224, 247, 240);
      doc.text(sanitizeForPdf(subtitle), margin, 51);
      writer.y = 96;
    },
  };

  writer.addHeader(headerTitle, headerSubtitle);
  return writer;
}

function finalizeWithPageNumbers(doc: jsPDF, fileName: string): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(102, 119, 129);
    doc.text(
      `SnapStudy Offline Study Guide · Built by ROMANO · Page ${p} of ${totalPages}`,
      42,
      pageHeight - 20
    );
    doc.text("snapstudy", pageWidth - 82, pageHeight - 20);
  }
  doc.save(fileName);
}

export function downloadChatPdf(
  chatTitle: string,
  messages: ChatMessage[]
): void {
  const cleanTitle = sanitizeForPdf(chatTitle) || "Study Chat";
  const writer = createPdfWriter(
    `SnapStudy Study Guide - ${cleanTitle}`,
    `Generated ${formatSavedDateTime(Date.now())} | Built by ROMANO`
  );

  const exportable = messages.filter(
    (m) => !m.isError && (m.text.trim() || m.poll || m.challenge || m.mockExam)
  );

  if (exportable.length === 0) {
    writer.addWrappedText("No study messages recorded yet in this conversation.");
  } else {
    for (const msg of exportable) {
      const who =
        msg.sender === "student"
          ? "You"
          : sanitizeForPdf(msg.senderLabel || cleanTitle) || "SnapStudy Tutor";
      const time = sanitizeForPdf(formatSavedDateTime(msg.timestamp));

      writer.ensureSpace(34);
      writer.addWrappedText(`${who} (${time})`, {
        fontSize: 10,
        bold: true,
        color: msg.sender === "student" ? [0, 128, 105] : [24, 119, 242],
        gapAfter: 2,
      });

      if (msg.quotedMessage) {
        writer.addWrappedText(
          `Replying to ${msg.quotedMessage.senderName}: "${msg.quotedMessage.snippet}"`,
          { fontSize: 9, color: [84, 101, 111], indent: 10, gapAfter: 3 }
        );
      }

      if (msg.imageDataUrl) {
        writer.addWrappedText("[Attached Note Photo]", {
          fontSize: 9.5,
          color: [84, 101, 111],
          indent: 8,
          gapAfter: 2,
        });
      }

      if (msg.poll) {
        writer.addWrappedText(`Poll: ${msg.poll.question}`, {
          fontSize: 10,
          bold: true,
          indent: 8,
          gapAfter: 2,
        });
        for (const opt of msg.poll.options) {
          writer.addWrappedText(`- ${opt.label} (${opt.votes} votes)`, {
            fontSize: 9.5,
            indent: 14,
            gapAfter: 2,
          });
        }
      }

      if (msg.challenge) {
        writer.addWrappedText(`Quiz Challenge: ${msg.challenge.title}`, {
          fontSize: 10,
          bold: true,
          indent: 8,
          gapAfter: 3,
        });
        msg.challenge.questions.forEach((q, idx) => {
          writer.addWrappedText(`${idx + 1}. ${q.question}`, {
            fontSize: 9.5,
            bold: true,
            indent: 12,
            gapAfter: 2,
          });
          const letter = ["A", "B", "C", "D"][q.correctIndex] ?? "A";
          writer.addWrappedText(
            `Answer: ${letter}) ${q.options[q.correctIndex] ?? ""} - ${q.explanation}`,
            { fontSize: 9, color: [0, 128, 105], indent: 18, gapAfter: 4 }
          );
        });
      }

      if (msg.mockExam) {
        writer.addWrappedText(
          `20-Question Mock Exam: ${msg.mockExam.title} (${msg.mockExam.subject})`,
          { fontSize: 10, bold: true, indent: 8, gapAfter: 3 }
        );
        msg.mockExam.questions.forEach((q, idx) => {
          const letter = ["A", "B", "C", "D"][q.correctIndex] ?? "A";
          writer.addWrappedText(`${idx + 1}. ${q.question}`, {
            fontSize: 9.5,
            indent: 12,
            gapAfter: 1,
          });
          writer.addWrappedText(
            `Marking Scheme: ${letter}) ${q.options[q.correctIndex] ?? ""} - ${q.explanation}`,
            { fontSize: 8.8, color: [0, 128, 105], indent: 18, gapAfter: 4 }
          );
        });
      }

      if (msg.text.trim()) {
        writer.addWrappedText(msg.text, {
          fontSize: 10,
          indent: 8,
          gapAfter: 8,
        });
      }
    }
  }

  finalizeWithPageNumbers(
    writer.doc,
    `snapstudy-${slugifyFileName(cleanTitle)}.pdf`
  );
}

export function downloadMockExamPdf(exam: MockExam): void {
  const cleanTitle = sanitizeForPdf(exam.title) || "20-Question Mock Exam";
  const cleanSubject = sanitizeForPdf(exam.subject) || "General Studies";
  const writer = createPdfWriter(
    cleanTitle,
    `${cleanSubject} | ${exam.questions.length} Questions (${exam.totalMarks} Marks) | Built by ROMANO`
  );

  writer.addWrappedText("SECTION A: EXAMINATION QUESTIONS (1 MARK EACH)", {
    fontSize: 11.5,
    bold: true,
    color: [0, 128, 105],
    gapAfter: 8,
  });

  exam.questions.forEach((q, idx) => {
    writer.ensureSpace(88);
    writer.addWrappedText(`${idx + 1}. ${q.question} [${q.marks || 1} mark]`, {
      fontSize: 10.5,
      bold: true,
      gapAfter: 3,
    });
    q.options.forEach((opt, optIdx) => {
      const letter = ["A", "B", "C", "D"][optIdx] ?? String(optIdx + 1);
      writer.addWrappedText(`${letter}) ${opt}`, {
        fontSize: 10,
        indent: 14,
        gapAfter: 2,
      });
    });
    writer.y += 4;
  });

  // Official Marking Scheme on fresh page
  writer.doc.addPage();
  writer.y = writer.margin;
  writer.addWrappedText("SECTION B: OFFICIAL MARKING SCHEME & EXPLANATIONS", {
    fontSize: 12,
    bold: true,
    color: [0, 128, 105],
    gapAfter: 4,
  });
  writer.addWrappedText(
    `${cleanTitle} (${cleanSubject}) - Total: ${exam.totalMarks} Marks`,
    { fontSize: 9.5, color: [84, 101, 111], gapAfter: 10 }
  );

  exam.questions.forEach((q, idx) => {
    const letter = ["A", "B", "C", "D"][q.correctIndex] ?? "A";
    const ansText = q.options[q.correctIndex] ?? "";
    writer.ensureSpace(46);
    writer.addWrappedText(
      `Q${idx + 1}. Answer: ${letter}) ${ansText} [${q.marks || 1} mark]`,
      {
        fontSize: 10,
        bold: true,
        color: [0, 128, 105],
        gapAfter: 2,
      }
    );
    writer.addWrappedText(`Explanation: ${q.explanation}`, {
      fontSize: 9.5,
      color: [59, 74, 84],
      indent: 12,
      gapAfter: 6,
    });
  });

  finalizeWithPageNumbers(
    writer.doc,
    `snapstudy-mock-exam-${slugifyFileName(cleanTitle)}.pdf`
  );
}

export function downloadFlashcardsPdf(flashcards: Flashcard[]): void {
  const writer = createPdfWriter(
    "SnapStudy Flashcard Revision Deck",
    `${flashcards.length} Cards | Exported ${formatSavedDateTime(Date.now())}`
  );

  flashcards.forEach((card, idx) => {
    writer.ensureSpace(58);
    writer.addWrappedText(
      `Card ${idx + 1} [${sanitizeForPdf(card.topic) || "Study Notes"}]`,
      {
        fontSize: 9.5,
        bold: true,
        color: [24, 119, 242],
        gapAfter: 2,
      }
    );
    writer.addWrappedText(`Q: ${card.question}`, {
      fontSize: 10.5,
      bold: true,
      gapAfter: 2,
    });
    writer.addWrappedText(`A: ${card.answer}`, {
      fontSize: 10,
      color: [0, 128, 105],
      indent: 10,
      gapAfter: 8,
    });
  });

  finalizeWithPageNumbers(writer.doc, "snapstudy-flashcards-deck.pdf");
}

export function downloadSavedGuidesPdf(
  savedMessages: ChatMessage[],
  resolveTitle: (chatId: ChatId) => string
): void {
  const writer = createPdfWriter(
    "SnapStudy Saved Study Guides",
    `${savedMessages.length} Saved Notes | Exported ${formatSavedDateTime(Date.now())}`
  );

  savedMessages.forEach((msg, idx) => {
    const title = sanitizeForPdf(resolveTitle(msg.chatId));
    writer.ensureSpace(44);
    writer.addWrappedText(
      `#${idx + 1} - ${title} (${formatSavedDateTime(msg.timestamp)})`,
      {
        fontSize: 10,
        bold: true,
        color: [0, 128, 105],
        gapAfter: 3,
      }
    );
    writer.addWrappedText(msg.text, {
      fontSize: 10,
      indent: 8,
      gapAfter: 8,
    });
  });

  finalizeWithPageNumbers(writer.doc, "snapstudy-saved-study-guides.pdf");
}
