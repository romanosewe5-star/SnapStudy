import React, { useState } from "react";
import { CheckCircle2, Trophy, XCircle } from "lucide-react";
import type { QuizChallenge } from "../types/study";

interface QuizChallengeCardProps {
  challenge: QuizChallenge;
  onSubmitAnswers: (selectedAnswers: Record<number, number>) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

export const QuizChallengeCard: React.FC<QuizChallengeCardProps> = ({
  challenge,
  onSubmitAnswers,
}) => {
  const [draftAnswers, setDraftAnswers] = useState<Record<number, number>>(
    () => challenge.selectedAnswers ?? {}
  );

  const answers = challenge.submitted ? challenge.selectedAnswers : draftAnswers;
  const total = challenge.questions.length;
  const answeredCount = Object.keys(answers).length;

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (challenge.submitted) return;
    setDraftAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  return (
    <div className="min-w-[250px] max-w-[320px] space-y-3 pr-2">
      {/* Header Banner */}
      <div className="rounded-xl bg-[#E7F8F0] border border-[#008069]/20 px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-4 h-4 text-[#008069] shrink-0" />
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#008069]">
              Quiz Challenge
            </p>
            <p className="font-display font-bold text-[13.5px] text-[#111B21] truncate">
              {challenge.title}
            </p>
          </div>
        </div>
        {challenge.submitted && typeof challenge.score === "number" && (
          <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#008069] text-white text-[11.5px] font-bold tabular-nums">
            {challenge.score}/{total}
          </span>
        )}
      </div>

      {/* Interactive Questions */}
      <div className="space-y-3">
        {challenge.questions.map((q, qIdx) => {
          const pickedIdx = answers[qIdx];
          return (
            <div
              key={qIdx}
              className="rounded-xl border border-black/8 bg-[#F8FAFC] p-2.5 space-y-1.5"
            >
              <p className="text-[13px] font-semibold text-[#111B21] leading-snug">
                <span className="text-[#008069] mr-1 tabular-nums">
                  {qIdx + 1}.
                </span>
                {q.question}
              </p>

              <div className="space-y-1">
                {q.options.map((opt, optIdx) => {
                  const isPicked = pickedIdx === optIdx;
                  const isCorrectOpt = q.correctIndex === optIdx;

                  let btnClass =
                    "bg-white border-black/10 text-[#111B21] hover:bg-[#F0F2F5]";
                  if (challenge.submitted) {
                    if (isCorrectOpt) {
                      btnClass =
                        "bg-[#DCFCE7] border-[#16A34A] text-[#14532D] font-semibold";
                    } else if (isPicked && !isCorrectOpt) {
                      btnClass =
                        "bg-[#FEE2E2] border-[#DC2626] text-[#7F1D1D]";
                    } else {
                      btnClass = "bg-white/60 border-black/6 text-[#667781]";
                    }
                  } else if (isPicked) {
                    btnClass =
                      "bg-[#E7F8F0] border-[#008069] text-[#006D5B] font-semibold";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={challenge.submitted}
                      onClick={() => handleSelectOption(qIdx, optIdx)}
                      aria-pressed={isPicked}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[12.5px] flex items-center justify-between gap-2 transition-colors ${btnClass}`}
                    >
                      <span className="min-w-0">
                        <strong className="mr-1.5">
                          {OPTION_LETTERS[optIdx] ?? optIdx + 1}.
                        </strong>
                        {opt}
                      </span>
                      {challenge.submitted && isCorrectOpt && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      )}
                      {challenge.submitted && isPicked && !isCorrectOpt && (
                        <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {challenge.submitted && q.explanation && (
                <p className="text-[11.5px] text-[#54656F] pt-0.5 leading-snug">
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Button OR Score + Group Leaderboard */}
      {!challenge.submitted ? (
        <button
          type="button"
          disabled={answeredCount === 0}
          onClick={() => onSubmitAnswers(draftAnswers)}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#008069] hover:bg-[#006D5B] disabled:bg-[#9CA3AF] text-white text-[13px] font-bold transition-colors"
        >
          Submit Answers ({answeredCount}/{total})
        </button>
      ) : (
        <div className="rounded-xl bg-white border border-black/10 p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-[13px] text-[#008069]">
              {challenge.score}/{total} Correct!
            </span>
            <span className="text-[11px] font-semibold text-[#667781]">
              Group Leaderboard
            </span>
          </div>

          <div className="space-y-1">
            {challenge.leaderboard.map((entry, idx) => (
              <div
                key={`${entry.name}_${idx}`}
                className={`flex items-center justify-between px-2 py-1 rounded-lg text-[12px] ${
                  entry.isMe
                    ? "bg-[#E7F8F0] font-bold text-[#006D5B]"
                    : "text-[#3B4A54]"
                }`}
              >
                <span className="tabular-nums">
                  {idx + 1}. {entry.name}
                </span>
                <span className="tabular-nums font-semibold">
                  {entry.score}/{entry.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
