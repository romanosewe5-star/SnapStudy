import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileDown,
  GraduationCap,
  XCircle,
} from "lucide-react";
import type { MockExam } from "../types/study";

interface MockExamCardProps {
  exam: MockExam;
  onSubmitAnswers: (selectedAnswers: Record<number, number>) => void;
  onDownloadExamPdf: (exam: MockExam) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

export const MockExamCard: React.FC<MockExamCardProps> = ({
  exam,
  onSubmitAnswers,
  onDownloadExamPdf,
}) => {
  const [draftAnswers, setDraftAnswers] = useState<Record<number, number>>(
    exam.selectedAnswers ?? {}
  );
  const [showMarkingScheme, setShowMarkingScheme] = useState(exam.submitted);

  const answers = exam.submitted ? exam.selectedAnswers : draftAnswers;
  const answeredCount = Object.keys(answers).length;
  const totalCount = exam.questions.length;

  const handleSelect = (qIdx: number, optIdx: number) => {
    if (exam.submitted) return;
    setDraftAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  return (
    <div
      data-testid="mock-exam-card"
      className="mt-1 mb-1.5 rounded-xl bg-[#F8FAFC] border border-[#008069]/25 overflow-hidden text-[#111B21]"
    >
      {/* Exam Header */}
      <div className="px-3 py-2.5 bg-gradient-to-r from-[#008069] to-[#005C4B] text-white flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-[#FEF08A] shrink-0" />
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#FEF08A]">
              20-Question Mock Exam · {exam.subject}
            </p>
          </div>
          <p className="font-display font-bold text-[14px] leading-snug truncate mt-0.5">
            {exam.title}
          </p>
        </div>

        <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-white tabular-nums">
          {exam.submitted
            ? `${exam.score ?? 0}/${exam.totalMarks} Marks`
            : `${answeredCount}/${totalCount}`}
        </span>
      </div>

      {/* Action Bar: Download PDF & Toggle Marking Scheme */}
      <div className="px-2.5 py-2 bg-[#E7F8F0]/75 border-b border-black/8 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onDownloadExamPdf(exam)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#008069] hover:bg-[#006D5B] text-white text-[11.5px] font-bold transition-colors"
        >
          <FileDown className="w-3.5 h-3.5" />
          Download Exam + Marking Scheme PDF
        </button>

        <button
          type="button"
          onClick={() => setShowMarkingScheme((s) => !s)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-black/10 hover:bg-[#F0F2F5] text-[#111B21] text-[11.5px] font-semibold transition-colors"
        >
          <ClipboardList className="w-3.5 h-3.5 text-[#008069]" />
          <span>{showMarkingScheme ? "Hide" : "Official"} Marking Scheme</span>
          {showMarkingScheme ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Scrollable 20 Questions */}
      <div className="p-2.5 space-y-2.5 max-h-[380px] overflow-y-auto study-scroll">
        {exam.questions.map((q, qIdx) => {
          const picked = answers[qIdx];
          return (
            <div
              key={qIdx}
              className="bg-white rounded-lg p-2.5 border border-black/8 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[12.5px] font-semibold leading-snug text-[#111B21]">
                  {qIdx + 1}. {q.question}
                </p>
                <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F0F2F5] text-[#54656F] tabular-nums">
                  {q.marks || 1} mk
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1">
                {q.options.map((opt, optIdx) => {
                  const isSelected = picked === optIdx;
                  const isCorrect = optIdx === q.correctIndex;
                  const showKey = exam.submitted || showMarkingScheme;

                  let styleClass =
                    "bg-[#F9FAFB] border-black/8 text-[#111B21] hover:bg-[#F0F2F5]";
                  if (showKey) {
                    if (isCorrect) {
                      styleClass =
                        "bg-[#DCFCE7] border-[#16A34A] text-[#14532D] font-semibold";
                    } else if (isSelected && !isCorrect) {
                      styleClass =
                        "bg-[#FEE2E2] border-[#DC2626] text-[#7F1D1D]";
                    }
                  } else if (isSelected) {
                    styleClass =
                      "bg-[#E7F8F0] border-[#008069] text-[#005C4B] font-semibold";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={exam.submitted}
                      onClick={() => handleSelect(qIdx, optIdx)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-md border text-[12px] flex items-center justify-between gap-2 transition-colors ${styleClass}`}
                    >
                      <span>
                        <strong className="mr-1.5">
                          {OPTION_LETTERS[optIdx] ?? optIdx + 1}.
                        </strong>
                        {opt}
                      </span>
                      {showKey && isCorrect && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      )}
                      {exam.submitted && isSelected && !isCorrect && (
                        <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {(exam.submitted || showMarkingScheme) && q.explanation && (
                <p className="text-[11.5px] text-[#3B4A54] bg-[#F0F2F5] rounded-md px-2 py-1.5 leading-snug">
                  <strong className="text-[#008069]">Marking Guide: </strong>
                  {OPTION_LETTERS[q.correctIndex] ?? "A"}) — {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Answers Bar */}
      {!exam.submitted ? (
        <div className="p-2.5 border-t border-black/8 bg-white">
          <button
            type="button"
            disabled={answeredCount === 0}
            onClick={() => {
              setShowMarkingScheme(true);
              onSubmitAnswers(draftAnswers);
            }}
            className="w-full min-h-[38px] rounded-lg bg-[#008069] hover:bg-[#006D5B] disabled:bg-[#9CA3AF] text-white text-[13px] font-bold transition-colors"
          >
            Submit Exam &amp; Grade ({answeredCount}/{totalCount} Answered)
          </button>
        </div>
      ) : (
        <div
          data-testid="mock-exam-score-banner"
          className="px-3 py-2.5 bg-[#DCFCE7] border-t border-[#16A34A]/25 flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#14532D]"
        >
          <span>
            Final Exam Score: {exam.score ?? 0}/{exam.totalMarks} (
            {Math.round(((exam.score ?? 0) / Math.max(1, exam.totalMarks)) * 100)}
            %)
          </span>
          <button
            type="button"
            onClick={() => onDownloadExamPdf(exam)}
            className="text-[11.5px] underline text-[#008069]"
          >
            Save PDF
          </button>
        </div>
      )}
    </div>
  );
};
