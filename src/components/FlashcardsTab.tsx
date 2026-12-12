import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  Layers,
  RotateCw,
  Trash2,
} from "lucide-react";
import type { Flashcard } from "../types/study";

interface FlashcardsTabProps {
  flashcards: Flashcard[];
  isPro: boolean;
  remainingFreePdfExports: number;
  onExportPdf: () => void;
  onClearAll: () => void;
  onGoToMakeFlashcards: () => void;
}

export const FlashcardsTab: React.FC<FlashcardsTabProps> = ({
  flashcards,
  isPro,
  remainingFreePdfExports,
  onExportPdf,
  onClearAll,
  onGoToMakeFlashcards,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    if (flashcards.length === 0) {
      setCurrentIndex(0);
      setIsFlipped(false);
    } else if (currentIndex >= flashcards.length) {
      setCurrentIndex(flashcards.length - 1);
      setIsFlipped(false);
    }
  }, [flashcards.length, currentIndex]);

  if (flashcards.length === 0) {
    return (
      <div className="flex-1 bg-[#F0F2F5] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-[#E7F8F0] text-[#008069] flex items-center justify-center mb-4">
          <Layers className="w-8 h-8" />
        </div>
        <h2 className="font-display font-bold text-[18px] text-[#111B21]">
          No flashcards yet
        </h2>
        <p className="mt-1.5 text-[14px] text-[#54656F] max-w-[300px] leading-relaxed">
          Switch to <strong className="text-[#111B21]">🗂️ Flashcard Maker</strong> mode in Tutor Chat and send notes or a topic to automatically build your flip deck.
        </p>
        <button
          type="button"
          onClick={onGoToMakeFlashcards}
          className="mt-5 min-h-[44px] px-5 py-2.5 rounded-full bg-[#008069] hover:bg-[#006D5B] text-white text-[14px] font-semibold shadow-xs transition-colors"
        >
          Create Flashcards in Chat
        </button>
      </div>
    );
  }

  const card = flashcards[currentIndex] ?? flashcards[0];

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setCurrentIndex((i) => i - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      setCurrentIndex((i) => i + 1);
    }
  };

  return (
    <div className="flex-1 bg-[#F0F2F5] flex flex-col justify-between p-4 overflow-y-auto study-scroll">
      {/* Top Deck Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p
            data-testid="flashcard-counter"
            className="font-display font-bold text-[15px] text-[#111B21] tabular-nums"
          >
            Card {currentIndex + 1} of {flashcards.length}
          </p>
          <p className="text-[12px] text-[#54656F] truncate">{card.topic}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#008069] hover:bg-[#006D5B] text-white text-[12px] font-semibold transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>PDF</span>
            {!isPro && (
              <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-white/20 text-white">
                {remainingFreePdfExports > 0 ? "1 Free" : "PRO 👑"}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white border border-black/10 hover:bg-[#FFF5F5] hover:text-[#DC2626] hover:border-[#FECACA] text-[#54656F] text-[12px] font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Progress Track */}
      <div className="w-full h-1.5 bg-black/8 rounded-full overflow-hidden my-3">
        <div
          className="h-full bg-[#008069] rounded-full transition-all duration-200"
          style={{ width: `${((currentIndex + 1) / flashcards.length) * 100}%` }}
        />
      </div>

      {/* Interactive Tap-to-Flip Flashcard */}
      <div className="flex-1 flex items-center justify-center py-2">
        <button
          type="button"
          onClick={() => setIsFlipped((f) => !f)}
          aria-pressed={isFlipped}
          aria-label={
            isFlipped
              ? `Answer: ${card.answer}. Tap to flip to question.`
              : `Question: ${card.question}. Tap to flip to answer.`
          }
          className="w-full min-h-[290px] sm:min-h-[320px] flashcard-perspective text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008069] rounded-2xl"
        >
          <div
            className={`relative w-full min-h-[290px] sm:min-h-[320px] flashcard-inner ${
              isFlipped ? "is-flipped" : ""
            }`}
          >
            {/* Front Face: Question */}
            <div
              aria-hidden={isFlipped}
              className="flashcard-face absolute inset-0 bg-white rounded-2xl border border-[#E4E6EB] shadow-[0_2px_8px_rgba(11,20,26,0.08)] p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E7F8F0] text-[#008069] text-[12px] font-bold tracking-wide">
                  Question
                </span>
                <span className="inline-flex items-center gap-1 text-[11.5px] text-[#667781] font-medium">
                  <RotateCw className="w-3.5 h-3.5" />
                  Tap to flip
                </span>
              </div>

              <div className="my-auto py-4">
                <p className="font-display font-semibold text-[18px] leading-[1.42] text-[#111B21]">
                  {card.question}
                </p>
              </div>

              <p className="text-[11.5px] text-[#667781] text-center">
                Tap card to reveal answer
              </p>
            </div>

            {/* Back Face: Answer */}
            <div
              aria-hidden={!isFlipped}
              className="flashcard-face flashcard-face-back absolute inset-0 bg-[#F8FAFC] rounded-2xl border-2 border-[#1877F2]/30 shadow-[0_2px_8px_rgba(11,20,26,0.08)] p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E7F3FF] text-[#1877F2] text-[12px] font-bold tracking-wide">
                  Answer
                </span>
                <span className="inline-flex items-center gap-1 text-[11.5px] text-[#667781] font-medium">
                  <RotateCw className="w-3.5 h-3.5" />
                  Tap to flip back
                </span>
              </div>

              <div className="my-auto py-4 overflow-y-auto study-scroll max-h-[200px]">
                <p className="text-[16px] leading-[1.5] text-[#111B21] font-medium">
                  {card.answer}
                </p>
              </div>

              <p className="text-[11.5px] text-[#667781] text-center">
                Tap card to see question
              </p>
            </div>
          </div>
        </button>
      </div>

      {/* Previous & Next Card Controls */}
      <div className="pt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={handlePrevious}
          disabled={currentIndex === 0}
          className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-black/10 hover:bg-[#F7F8FA] disabled:opacity-45 disabled:pointer-events-none text-[#111B21] text-[14px] font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={currentIndex >= flashcards.length - 1}
          className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006D5B] disabled:opacity-45 disabled:pointer-events-none text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
        >
          Next Card
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
