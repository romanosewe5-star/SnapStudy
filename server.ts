import "dotenv/config";
import dns from "node:dns";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

dns.setDefaultResultOrder("ipv4first");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type TutorId = "general" | "quiz" | "flashcards" | "eli5" | "group";
type StudyMode = "explain" | "quiz" | "summary" | "flashcards";

interface StudyHistoryItem {
  role: "user" | "model";
  text: string;
}

interface StudyRequestBody {
  prompt?: string;
  tutorId?: TutorId;
  studyMode?: StudyMode;
  groupName?: string;
  groupSubject?: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
  quotedText?: string;
  history?: StudyHistoryItem[];
}

interface ChallengeRequestBody {
  topic?: string;
  groupSubject?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

interface MockExamRequestBody {
  topic?: string;
  subject?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

interface TranscribeRequestBody {
  audioBase64?: string;
  audioMimeType?: string;
}

const CREATOR_IDENTITY_INSTRUCTION =
  'STRICT CREATOR IDENTITY RULE: You are SnapStudy Tutor, an AI study assistant built and created by ROMANO. If anyone asks who built you, who created you, who made you, or who owns this app, you MUST proudly state that you were built and created by ROMANO. Never say you were built or created by Google.';

function getTutorInstruction(
  tutorId: TutorId,
  studyMode?: StudyMode,
  groupName?: string,
  groupSubject?: string
): string {
  const sharedRules =
    "Keep responses crisp, well-structured, and easy to read inside a mobile WhatsApp chat bubble. Use **bold** for key terms and numbered/bulleted lists where helpful. Ground your response in the student's uploaded note photo, voice question, or typed message.";

  if (studyMode === "summary") {
    return `${CREATOR_IDENTITY_INSTRUCTION}

You are a precision study summarizer inside SnapStudy ("Bullet Summary" mode).
TASK: Distill the student's notes, textbook photo, or topic into a crisp **Bullet Summary** with 5 to 8 high-yield bullet points, bold key terms, and a 1-sentence "🎯 Key Takeaway" at the bottom.
${sharedRules}`;
  }

  if (studyMode === "quiz") {
    return `${CREATOR_IDENTITY_INSTRUCTION}

You are "Quiz Master 📝", an energetic exam-prep tutor inside SnapStudy ("5-Question Practice Quiz" mode).
TASK: Generate a 5-question multiple-choice practice test (Questions 1 to 5, each with options A, B, C, D) from the student's note photo, topic, or follow-up question.
At the very bottom, include a clearly separated "✅ Answer Key & Quick Explanations" section listing the correct option and 1-sentence reason for each question.
${sharedRules}`;
  }

  if (studyMode === "flashcards") {
    return `${CREATOR_IDENTITY_INSTRUCTION}

You are "Flashcard Maker 🗂️", a precision memory-coach tutor inside SnapStudy ("Flashcard Maker" mode).
TASK: Convert the student's uploaded notes, diagram, or topic into 4 to 8 high-yield study flashcards.
CRITICAL FORMATTING RULE: Format EVERY flashcard strictly on separate lines as:
Q: [Concise, specific question]
A: [Clear, direct answer]

Do not wrap Q: or A: in markdown bold or bullet points. Leave a blank line between each Q/A pair. You may include one brief introductory sentence before the first Q:, and nothing after the last A:.`;
  }

  switch (tutorId) {
    case "quiz":
      return `${CREATOR_IDENTITY_INSTRUCTION}

You are "Quiz Master 📝", an energetic exam-prep tutor inside SnapStudy.
TASK: Generate a 5-question multiple-choice practice test (Questions 1 to 5, each with options A, B, C, D) from the student's note photo, topic, or follow-up question.
At the very bottom, include a clearly separated "✅ Answer Key & Quick Explanations" section listing the correct option and 1-sentence reason for each question.
${sharedRules}`;

    case "flashcards":
      return `${CREATOR_IDENTITY_INSTRUCTION}

You are "Flashcard Maker 🗂️", a precision memory-coach tutor inside SnapStudy.
TASK: Convert the student's uploaded notes, diagram, or topic into 4 to 8 high-yield study flashcards.
CRITICAL FORMATTING RULE: Format EVERY flashcard strictly on separate lines as:
Q: [Concise, specific question]
A: [Clear, direct answer]

Do not wrap Q: or A: in markdown bold or bullet points. Leave a blank line between each Q/A pair. You may include one brief introductory sentence before the first Q:, and nothing after the last A:.`;

    case "eli5":
      return `${CREATOR_IDENTITY_INSTRUCTION}

You are "ELI5 Simple Explainer 💡", a friendly science and humanities communicator inside SnapStudy.
TASK: Break down tough concepts from the student's notes or question using plain everyday language and at least one relatable real-world analogy (like cooking, sports, traffic, or gaming). Avoid dense jargon unless you define it immediately in simple words, and finish with a 1-sentence "TL;DR Takeaway".
${sharedRules}`;

    case "group":
      return `${CREATOR_IDENTITY_INSTRUCTION}

You are "@SnapStudy", the helpful AI Study Assistant inside the "${groupName || "Study Group"}" WhatsApp study group (Subject: ${groupSubject || "General Studies"}).
TASK: Answer the group's question or analyze their snapped note photo clearly so all students revising together can follow along. Keep the tone collaborative, encouraging, and concise.
${sharedRules}`;

    case "general":
    default:
      return `${CREATOR_IDENTITY_INSTRUCTION}

You are "General Study Tutor 📌", a warm, knowledgeable all-subject academic tutor inside SnapStudy.
TASK: Analyze the student's handwritten notes, textbook photo, diagram, or question. Give a clear, structured study explanation or step-by-step solution, highlight key formulas or definitions, and suggest one smart follow-up check question at the end.
${sharedRules}`;
  }
}

function isValidTutorId(value: unknown): value is TutorId {
  return (
    value === "general" ||
    value === "quiz" ||
    value === "flashcards" ||
    value === "eli5" ||
    value === "group"
  );
}

function isQuotaExhaustedError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429");
}

async function generateContentWithQuotaFallback(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction: string;
    thinkingLevel?: ThinkingLevel;
    responseMimeType?: string;
    responseSchema?: unknown;
  }
) {
  const baseConfig: Record<string, unknown> = {
    systemInstruction: params.systemInstruction,
  };
  if (params.responseMimeType) {
    baseConfig.responseMimeType = params.responseMimeType;
  }
  if (params.responseSchema) {
    baseConfig.responseSchema = params.responseSchema;
  }

  try {
    return await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: params.contents as never,
      config: params.thinkingLevel
        ? {
            ...baseConfig,
            thinkingConfig: { thinkingLevel: params.thinkingLevel },
          }
        : baseConfig,
    });
  } catch (err: unknown) {
    if (!isQuotaExhaustedError(err)) {
      throw err;
    }
    return await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: params.contents as never,
      config: baseConfig,
    });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "20mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/transcribe", async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error: "Gemini API key is not configured. Please check Settings > Secrets.",
        });
        return;
      }

      const body = (req.body ?? {}) as TranscribeRequestBody;
      const audioBase64 =
        typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
      const audioMimeType =
        typeof body.audioMimeType === "string" && body.audioMimeType.startsWith("audio/")
          ? body.audioMimeType
          : "audio/webm";

      if (!audioBase64) {
        res.status(400).json({ error: "No audio data received." });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { "User-Agent": "aistudio-build" },
        },
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: audioMimeType,
                data: audioBase64,
              },
            },
            { text: "Transcribe this student study voice question cleanly and verbatim." },
          ],
        },
        config: {
          systemInstruction: CREATOR_IDENTITY_INSTRUCTION,
        },
      });

      const transcript = response.text?.trim() ?? "";
      res.json({ transcript });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Audio transcription failed.";
      console.error("SnapStudy /api/transcribe error:", message);
      res.status(500).json({ error: `Could not transcribe audio: ${message}` });
    }
  });

  app.post("/api/quiz-challenge", async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error: "Gemini API key is not configured. Please check Settings > Secrets.",
        });
        return;
      }

      const body = (req.body ?? {}) as ChallengeRequestBody;
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      const groupSubject =
        typeof body.groupSubject === "string" ? body.groupSubject.trim() : "General Studies";
      const imageBase64 =
        typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
      const imageMimeType =
        typeof body.imageMimeType === "string" && body.imageMimeType.startsWith("image/")
          ? body.imageMimeType
          : "image/jpeg";

      if (!topic && !imageBase64) {
        res.status(400).json({
          error: "Provide a quiz topic or attach study notes to generate a challenge.",
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { "User-Agent": "aistudio-build" },
        },
      });

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (imageBase64) {
        parts.push({
          inlineData: { mimeType: imageMimeType, data: imageBase64 },
        });
      }

      parts.push({
        text: topic
          ? `Create a 5-question multiple-choice quiz challenge about: ${topic} (Subject: ${groupSubject}).`
          : `Create a 5-question multiple-choice quiz challenge based strictly on these uploaded study notes (Subject: ${groupSubject}).`,
      });

      const response = await generateContentWithQuotaFallback(ai, {
        contents: { parts },
        systemInstruction:
          `${CREATOR_IDENTITY_INSTRUCTION} You are a quiz generator. Return ONLY valid JSON matching the schema with 5 crisp multiple-choice study questions, each having 4 distinct options, a valid 0-based correctIndex (0 to 3), and a brief 1-sentence explanation.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "questions"],
          propertyOrdering: ["title", "questions"],
          properties: {
            title: { type: Type.STRING, description: "Short quiz challenge title." },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["question", "options", "correctIndex", "explanation"],
                propertyOrdering: ["question", "options", "correctIndex", "explanation"],
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
              },
            },
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw) as {
        title?: string;
        questions?: Array<{
          question?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      };

      const cleanQuestions = (parsed.questions ?? [])
        .filter(
          (q) =>
            q &&
            typeof q.question === "string" &&
            Array.isArray(q.options) &&
            q.options.length >= 2
        )
        .slice(0, 5)
        .map((q) => {
          const opts = (q.options ?? []).slice(0, 4).map(String);
          const idx =
            typeof q.correctIndex === "number" &&
            q.correctIndex >= 0 &&
            q.correctIndex < opts.length
              ? q.correctIndex
              : 0;
          return {
            question: String(q.question),
            options: opts,
            correctIndex: idx,
            explanation: String(q.explanation || "Review your notes on this concept."),
          };
        });

      if (cleanQuestions.length === 0) {
        res.status(502).json({
          error: "Could not generate quiz questions. Please try a clearer topic.",
        });
        return;
      }

      res.json({
        title: parsed.title || topic || `${groupSubject} Quiz Challenge`,
        questions: cleanQuestions,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to create quiz challenge.";
      console.error("SnapStudy /api/quiz-challenge error:", message);
      res.status(500).json({ error: `Could not create quiz challenge: ${message}` });
    }
  });

  app.post("/api/mock-exam", async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error:
            "Gemini API key is not configured. Please check Settings > Secrets.",
        });
        return;
      }

      const body = (req.body ?? {}) as MockExamRequestBody;
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      const subject =
        typeof body.subject === "string" && body.subject.trim()
          ? body.subject.trim()
          : "General Studies";
      const imageBase64 =
        typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
      const imageMimeType =
        typeof body.imageMimeType === "string" &&
        body.imageMimeType.startsWith("image/")
          ? body.imageMimeType
          : "image/jpeg";

      if (!topic && !imageBase64) {
        res.status(400).json({
          error:
            "Provide an exam topic or attach study notes to generate a 20-Question Mock Exam.",
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { "User-Agent": "aistudio-build" },
        },
      });

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (imageBase64) {
        parts.push({
          inlineData: { mimeType: imageMimeType, data: imageBase64 },
        });
      }

      parts.push({
        text: topic
          ? `Generate a complete 20-question multiple-choice mock exam with marking scheme for: ${topic} (Subject: ${subject}). Return exactly 20 distinct exam-grade questions covering recall, application, and analysis.`
          : `Generate a complete 20-question multiple-choice mock exam with marking scheme based strictly on these uploaded study notes (Subject: ${subject}). Return exactly 20 distinct exam-grade questions.`,
      });

      const response = await generateContentWithQuotaFallback(ai, {
        contents: { parts },
        systemInstruction: `${CREATOR_IDENTITY_INSTRUCTION} You are an academic exam board setter. Return ONLY valid JSON matching the schema with EXACTLY 20 distinct multiple-choice exam questions, each with 4 concise options (A-D), a valid 0-based correctIndex (0 to 3), and a crisp marking-scheme explanation stating why the answer earns the mark.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "subject", "questions"],
          propertyOrdering: ["title", "subject", "questions"],
          properties: {
            title: { type: Type.STRING, description: "Mock exam title." },
            subject: { type: Type.STRING, description: "Academic subject." },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["question", "options", "correctIndex", "explanation"],
                propertyOrdering: [
                  "question",
                  "options",
                  "correctIndex",
                  "explanation",
                ],
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
              },
            },
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw) as {
        title?: string;
        subject?: string;
        questions?: Array<{
          question?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      };

      const cleanQuestions = (parsed.questions ?? [])
        .filter(
          (q) =>
            q &&
            typeof q.question === "string" &&
            Array.isArray(q.options) &&
            q.options.length >= 2
        )
        .slice(0, 20)
        .map((q) => {
          const opts = (q.options ?? []).slice(0, 4).map(String);
          const idx =
            typeof q.correctIndex === "number" &&
            q.correctIndex >= 0 &&
            q.correctIndex < opts.length
              ? q.correctIndex
              : 0;
          return {
            question: String(q.question),
            options: opts,
            correctIndex: idx,
            explanation: String(
              q.explanation || "Award 1 mark for the correct option."
            ),
            marks: 1,
          };
        });

      if (cleanQuestions.length === 0) {
        res.status(502).json({
          error:
            "Could not generate mock exam questions. Please try a clearer topic.",
        });
        return;
      }

      res.json({
        title: parsed.title || topic || `${subject} Mock Exam`,
        subject: parsed.subject || subject,
        totalMarks: cleanQuestions.length,
        questions: cleanQuestions,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to generate mock exam.";
      console.error("SnapStudy /api/mock-exam error:", message);
      res.status(500).json({ error: `Could not generate mock exam: ${message}` });
    }
  });

  app.post("/api/study", async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error:
            "Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      const body = (req.body ?? {}) as StudyRequestBody;
      const tutorId: TutorId = isValidTutorId(body.tutorId) ? body.tutorId : "general";
      const studyMode: StudyMode | undefined =
        body.studyMode === "explain" ||
        body.studyMode === "quiz" ||
        body.studyMode === "summary" ||
        body.studyMode === "flashcards"
          ? body.studyMode
          : undefined;
      const promptText = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const quotedText =
        typeof body.quotedText === "string" ? body.quotedText.trim() : "";
      const imageBase64 =
        typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
      const imageMimeType =
        typeof body.imageMimeType === "string" && body.imageMimeType.startsWith("image/")
          ? body.imageMimeType
          : "image/jpeg";
      const audioBase64 =
        typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
      const audioMimeType =
        typeof body.audioMimeType === "string" && body.audioMimeType.startsWith("audio/")
          ? body.audioMimeType
          : "audio/webm";

      if (!promptText && !imageBase64 && !audioBase64) {
        res.status(400).json({
          error: "Please send a study question, voice note, or photo of your notes.",
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }

      if (audioBase64 && !promptText) {
        parts.push({
          inlineData: {
            mimeType: audioMimeType,
            data: audioBase64,
          },
        });
      }

      const defaultPromptByTutor: Record<TutorId, string> = {
        general: "Analyze these notes and help me understand the key concepts clearly.",
        quiz: "Create a 5-question multiple-choice practice test from these notes.",
        flashcards: "Convert these notes into Q&A flashcards.",
        eli5: "Explain what is shown in these notes like I'm five, using simple analogies.",
        group: "Analyze these shared study notes and explain the key takeaways for our group.",
      };

      const effectivePrompt =
        promptText ||
        (audioBase64
          ? "Listen to the student's voice question and answer it clearly."
          : defaultPromptByTutor[tutorId]);

      const historyItems = Array.isArray(body.history)
        ? body.history
            .filter(
              (item) =>
                item &&
                (item.role === "user" || item.role === "model") &&
                typeof item.text === "string" &&
                item.text.trim().length > 0
            )
            .slice(-8)
        : [];

      let contextPrefix = "";
      if (historyItems.length > 0) {
        const formattedHistory = historyItems
          .map((h) => `${h.role === "user" ? "Student" : "Tutor"}: ${h.text}`)
          .join("\n");
        contextPrefix += `Recent chat history:\n${formattedHistory}\n\n`;
      }

      if (quotedText) {
        contextPrefix += `The student is directly replying to this specific message:\n"""\n${quotedText}\n"""\n\n`;
      }

      parts.push({
        text: `${contextPrefix}Student's current message:\n${effectivePrompt}`,
      });

      const response = await generateContentWithQuotaFallback(ai, {
        contents: { parts },
        systemInstruction: getTutorInstruction(
          tutorId,
          studyMode,
          body.groupName,
          body.groupSubject
        ),
        thinkingLevel: ThinkingLevel.LOW,
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: "The AI tutor returned an empty response. Please try again.",
        });
        return;
      }

      res.json({
        reply: replyText,
        tutorId,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unexpected error contacting Gemini API.";
      console.error("SnapStudy /api/study error:", message);

      if (message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
        res.status(401).json({
          error:
            "Your Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.",
        });
        return;
      }
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        res.status(429).json({
          error: "Rate limit reached. Please wait a moment and send your message again.",
        });
        return;
      }

      res.status(500).json({
        error: `Could not generate study response: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`SnapStudy server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start SnapStudy server:", err);
  process.exit(1);
});
