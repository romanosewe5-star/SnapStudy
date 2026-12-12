import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Copy,
  Gamepad2,
  Lightbulb,
  Lock,
  RotateCcw,
  Send,
  Share2,
  Shuffle,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  UserPlus,
  Zap,
} from "lucide-react";
import type {
  BlitzDeckId,
  BlitzQuestion,
  BrainBreakState,
  Flashcard,
  IncomingBlitzChallenge,
  StudyPartner,
  UnscrambleTerm,
} from "../types/study";
import {
  BLITZ_DECK_LABELS,
  BLITZ_ROUND_SECONDS,
  buildBlitzChallengeUrl,
  buildBlitzDeck,
  buildBlitzWhatsAppShareUrl,
  calculateBlitzPoints,
  checkUnscrambledAnswer,
  formatCountdownMmSs,
  getBrainBreakStatus,
  scrambleWord,
  UNSCRAMBLE_ROUND_SECONDS,
  UNSCRAMBLE_TERMS,
} from "../utils/brainBreakLogic";
import { DEFAULT_GROUP_BUDDIES, formatChatTimestamp } from "../utils/studyLogic";

interface BrainBreakScreenProps {
  brainBreakState: BrainBreakState;
  isPro: boolean;
  flashcards: Flashcard[];
  studyPartners: StudyPartner[];
  incomingChallenge: IncomingBlitzChallenge | null;
  onDismissIncomingChallenge: () => void;
  onTickBreakExpiry: () => void;
  onUpdateBestScores: (scores: {
    bestBlitzScore?: number;
    bestUnscrambleScore?: number;
  }) => void;
  onAddStudyPartner: (name: string, subject: string) => StudyPartner;
  onSendPartnerChallenge: (
    partnerId: StudyPartner["id"],
    score: number,
    deckLabel: string
  ) => void;
  onBack: () => void;
}

type ActiveGameMode = "hub" | "blitz_play" | "blitz_result" | "unscramble_play" | "unscramble_result";

export const BrainBreakScreen: React.FC<BrainBreakScreenProps> = ({
  brainBreakState,
  isPro,
  flashcards,
  studyPartners,
  incomingChallenge,
  onDismissIncomingChallenge,
  onTickBreakExpiry,
  onUpdateBestScores,
  onAddStudyPartner,
  onSendPartnerChallenge,
  onBack,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [mode, setMode] = useState<ActiveGameMode>("hub");

  // Blitz state
  const [selectedDeck, setSelectedDeck] = useState<BlitzDeckId>(() =>
    incomingChallenge?.deck ?? (flashcards.length >= 2 ? "flashcards" : "science")
  );
  const [blitzQuestions, setBlitzQuestions] = useState<BlitzQuestion[]>([]);
  const [blitzIndex, setBlitzIndex] = useState(0);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzCorrect, setBlitzCorrect] = useState(0);
  const [blitzAttempted, setBlitzAttempted] = useState(0);
  const [blitzFastCount, setBlitzFastCount] = useState(0);
  const [blitzSecondsLeft, setBlitzSecondsLeft] = useState(BLITZ_ROUND_SECONDS);
  const [blitzFeedback, setBlitzFeedback] = useState<{
    selectedIdx: number;
    isCorrect: boolean;
    points: number;
  } | null>(null);
  const questionStartRef = useRef<number>(Date.now());
  const blitzAdvanceTimerRef = useRef<number | null>(null);

  // Challenge Partner Sheet state
  const [challengeSheetOpen, setChallengeSheetOpen] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState("");
  const [newPartnerSubject, setNewPartnerSubject] = useState("");
  const [showAddPartnerForm, setShowAddPartnerForm] = useState(false);
  const [challengedPartnerToast, setChallengedPartnerToast] = useState<string | null>(
    null
  );
  const [copiedChallengeLink, setCopiedChallengeLink] = useState(false);

  // Unscramble state
  const [unscrambleQueue, setUnscrambleQueue] = useState<UnscrambleTerm[]>([]);
  const [unscrambleIndex, setUnscrambleIndex] = useState(0);
  const [scrambledLetters, setScrambledLetters] = useState("");
  const [unscrambleGuess, setUnscrambleGuess] = useState("");
  const [unscrambleScore, setUnscrambleScore] = useState(0);
  const [unscrambleSolved, setUnscrambleSolved] = useState(0);
  const [unscrambleSecondsLeft, setUnscrambleSecondsLeft] = useState(
    UNSCRAMBLE_ROUND_SECONDS
  );
  const [unscrambleFeedback, setUnscrambleFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const status = useMemo(
    () => getBrainBreakStatus(brainBreakState, isPro, now),
    [brainBreakState, isPro, now]
  );

  // Master 1-second tick for Pomodoro 3-minute break & 25-minute cooldown
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Immediately lock active mini-games when 3-minute timer expires
  useEffect(() => {
    if (status.mode !== "active") {
      onTickBreakExpiry();
      if (blitzAdvanceTimerRef.current) {
        window.clearTimeout(blitzAdvanceTimerRef.current);
        blitzAdvanceTimerRef.current = null;
      }
      if (mode === "blitz_play" || mode === "unscramble_play") {
        setMode("hub");
      }
      setChallengeSheetOpen(false);
    }
  }, [status.mode, mode, onTickBreakExpiry]);

  // 60-second Concept Blitz countdown
  useEffect(() => {
    if (mode !== "blitz_play" || status.mode !== "active") return;
    if (blitzSecondsLeft <= 0) {
      onUpdateBestScores({ bestBlitzScore: blitzScore });
      setMode("blitz_result");
      return;
    }
    const timer = window.setTimeout(() => {
      setBlitzSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [mode, status.mode, blitzSecondsLeft, blitzScore, onUpdateBestScores]);

  // 60-second Term Unscramble countdown
  useEffect(() => {
    if (mode !== "unscramble_play" || status.mode !== "active") return;
    if (unscrambleSecondsLeft <= 0) {
      onUpdateBestScores({ bestUnscrambleScore: unscrambleScore });
      setMode("unscramble_result");
      return;
    }
    const timer = window.setTimeout(() => {
      setUnscrambleSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [
    mode,
    status.mode,
    unscrambleSecondsLeft,
    unscrambleScore,
    onUpdateBestScores,
  ]);

  useEffect(() => {
    return () => {
      if (blitzAdvanceTimerRef.current) {
        window.clearTimeout(blitzAdvanceTimerRef.current);
      }
    };
  }, []);

  const startBlitzGame = (deckToUse: BlitzDeckId = selectedDeck) => {
    if (status.mode !== "active") return;
    const effectiveDeck =
      deckToUse === "flashcards" && flashcards.length < 2 ? "science" : deckToUse;
    const questions = buildBlitzDeck(effectiveDeck, flashcards);
    setSelectedDeck(effectiveDeck);
    setBlitzQuestions(questions);
    setBlitzIndex(0);
    setBlitzScore(0);
    setBlitzCorrect(0);
    setBlitzAttempted(0);
    setBlitzFastCount(0);
    setBlitzSecondsLeft(BLITZ_ROUND_SECONDS);
    setBlitzFeedback(null);
    questionStartRef.current = Date.now();
    setMode("blitz_play");
  };

  const handleSelectBlitzOption = (optionIdx: number) => {
    if (blitzFeedback || mode !== "blitz_play" || status.mode !== "active") return;
    const currentQ = blitzQuestions[blitzIndex];
    if (!currentQ) return;

    const elapsedMs = Date.now() - questionStartRef.current;
    const isCorrect = optionIdx === currentQ.correctIndex;
    const points = calculateBlitzPoints(isCorrect, elapsedMs);

    const nextScore = blitzScore + points;
    setBlitzScore(nextScore);
    setBlitzAttempted((a) => a + 1);
    if (isCorrect) {
      setBlitzCorrect((c) => c + 1);
      if (points >= 10) setBlitzFastCount((f) => f + 1);
    }
    setBlitzFeedback({ selectedIdx: optionIdx, isCorrect, points });

    blitzAdvanceTimerRef.current = window.setTimeout(() => {
      setBlitzFeedback(null);
      if (blitzIndex + 1 < blitzQuestions.length) {
        setBlitzIndex((i) => i + 1);
        questionStartRef.current = Date.now();
      } else {
        // Reshuffle deck if student clears all questions before 60s ends
        const nextRound = buildBlitzDeck(selectedDeck, flashcards);
        setBlitzQuestions(nextRound);
        setBlitzIndex(0);
        questionStartRef.current = Date.now();
      }
    }, 520);
  };

  const startUnscrambleGame = () => {
    if (status.mode !== "active") return;
    const shuffled = [...UNSCRAMBLE_TERMS].sort(() => Math.random() - 0.5);
    setUnscrambleQueue(shuffled);
    setUnscrambleIndex(0);
    setScrambledLetters(scrambleWord(shuffled[0].word));
    setUnscrambleGuess("");
    setUnscrambleScore(0);
    setUnscrambleSolved(0);
    setUnscrambleSecondsLeft(UNSCRAMBLE_ROUND_SECONDS);
    setUnscrambleFeedback(null);
    setMode("unscramble_play");
  };

  const advanceUnscrambleWord = (nextIdx: number) => {
    const wrapped = nextIdx % unscrambleQueue.length;
    const nextTerm = unscrambleQueue[wrapped];
    setUnscrambleIndex(wrapped);
    setScrambledLetters(scrambleWord(nextTerm.word));
    setUnscrambleGuess("");
  };

  const handleSubmitUnscramble = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== "unscramble_play" || status.mode !== "active") return;
    const currentTerm = unscrambleQueue[unscrambleIndex];
    if (!currentTerm) return;

    if (checkUnscrambledAnswer(unscrambleGuess, currentTerm.word)) {
      const nextScore = unscrambleScore + 10;
      setUnscrambleScore(nextScore);
      setUnscrambleSolved((s) => s + 1);
      setUnscrambleFeedback({
        ok: true,
        message: `+10 pts! "${currentTerm.word}" solved!`,
      });
      advanceUnscrambleWord(unscrambleIndex + 1);
      window.setTimeout(() => setUnscrambleFeedback(null), 1100);
    } else {
      setUnscrambleFeedback({
        ok: false,
        message: "Not quite — check the hint or reshuffle!",
      });
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://snapstudy.app";
  const deckLabel = BLITZ_DECK_LABELS[selectedDeck];
  const waShareUrl = buildBlitzWhatsAppShareUrl(
    blitzScore,
    deckLabel,
    selectedDeck,
    origin
  );
  const directChallengeUrl = buildBlitzChallengeUrl(
    blitzScore,
    deckLabel,
    selectedDeck,
    origin
  );

  const handleCopyBlitzLink = async () => {
    try {
      await navigator.clipboard.writeText(directChallengeUrl);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = directChallengeUrl;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedChallengeLink(true);
    window.setTimeout(() => setCopiedChallengeLink(false), 2200);
  };

  const handleCreateAndChallengePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartnerName.trim()) return;
    const created = onAddStudyPartner(newPartnerName, newPartnerSubject);
    onSendPartnerChallenge(created.id, blitzScore, deckLabel);
    setNewPartnerName("");
    setNewPartnerSubject("");
    setShowAddPartnerForm(false);
    setChallengedPartnerToast(
      `Challenge sent to ${created.name}! (${blitzScore} pts)`
    );
    window.setTimeout(() => setChallengedPartnerToast(null), 2600);
  };

  const currentBlitzQuestion = blitzQuestions[blitzIndex];
  const currentUnscrambleTerm = unscrambleQueue[unscrambleIndex];
  const isFinalThirtySeconds =
    status.mode === "active" && status.breakRemainingSec <= 30;

  return (
    <div className="flex flex-col flex-1 min-h-0 relative wallpaper-beige">
      {/* Top WhatsApp Header (#008069) */}
      <header className="bg-[#008069] text-white shrink-0 shadow-sm z-30 px-2 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to SnapStudy"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 shrink-0 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5 text-[#FEF08A]" />
          </div>

          <div className="min-w-0">
            <h1 className="font-display font-bold text-[15.5px] leading-tight truncate">
              Brain Break 🎮
            </h1>
            <p className="text-[11px] text-white/80 leading-tight truncate">
              Strict 3-min study break
            </p>
          </div>
        </div>

        {/* Prominent Pomodoro Countdown Pill */}
        <div
          data-testid="break-countdown-pill"
          className={`px-2.5 py-1.5 rounded-full text-[11.5px] font-bold tabular-nums whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-2xs ${
            status.mode !== "active"
              ? "bg-[#FEE2E2] text-[#991B1B]"
              : isFinalThirtySeconds
                ? "bg-[#FEF08A] text-[#92400E] animate-pulse"
                : "bg-white text-[#008069]"
          }`}
        >
          <Timer className="w-3.5 h-3.5 shrink-0" />
          <span>
            {status.mode === "active"
              ? `Break Time Left: ${formatCountdownMmSs(status.breakRemainingSec)}`
              : status.mode === "cooldown"
                ? `Locked · ${formatCountdownMmSs(status.cooldownRemainingSec)}`
                : "Break Locked 🔒"}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto study-scroll p-3.5 space-y-3.5 relative">
        {/* Incoming Partner Blitz Challenge Banner */}
        {incomingChallenge && status.mode === "active" && mode === "hub" && (
          <div className="bg-[#D9FDD3] border border-[#008069]/25 rounded-2xl p-3 shadow-xs flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-[#008069] flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 shrink-0" />
                Challenge from {incomingChallenge.challenger}
              </p>
              <p className="text-[13px] text-[#111B21] font-medium mt-0.5">
                Beat <strong>{incomingChallenge.score} pts</strong> in{" "}
                {BLITZ_DECK_LABELS[incomingChallenge.deck]}!
              </p>
            </div>
            <button
              type="button"
              onClick={() => startBlitzGame(incomingChallenge.deck)}
              className="shrink-0 min-h-[36px] px-3 py-1.5 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[12px] font-bold"
            >
              Accept
            </button>
          </div>
        )}

        {/* HUB VIEW */}
        {mode === "hub" && (
          <>
            {/* Anti-Distraction Rule Strip */}
            <div className="bg-white/95 rounded-2xl p-3 border border-black/8 shadow-2xs flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-[#111B21]">
                  Pomodoro Focus Guard Active
                </p>
                <p className="text-[11.5px] text-[#54656F] mt-0.5">
                  Auto-locks after 3 minutes for a 25-min study block. 100% Free Forever!
                </p>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#E7F8F0] text-[#008069] text-[11px] font-bold tabular-nums">
                Free Forever
              </span>
            </div>

            {/* Mode A Card: 60-Second Concept Blitz */}
            <section className="bg-white rounded-2xl border border-black/8 shadow-sm overflow-hidden">
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E7F8F0] text-[#008069] flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-[15.5px] text-[#111B21]">
                        60-Second Concept Blitz
                      </h2>
                      <p className="text-[12px] text-[#54656F]">
                        Speed MCQs · +10 pts for fast answers · Challenge partners
                      </p>
                    </div>
                  </div>
                  {brainBreakState.bestBlitzScore > 0 && (
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#FEF08A] text-[#854D0E] text-[11px] font-bold tabular-nums">
                      Best: {brainBreakState.bestBlitzScore}
                    </span>
                  )}
                </div>

                {/* Deck Picker Pills */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#667781]">
                    Choose Question Deck
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        "flashcards",
                        "science",
                        "math",
                        "history",
                        "logic",
                      ] as BlitzDeckId[]
                    ).map((deckId) => {
                      const disabled =
                        deckId === "flashcards" && flashcards.length < 2;
                      const active = selectedDeck === deckId;
                      return (
                        <button
                          key={deckId}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSelectedDeck(deckId)}
                          className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
                            disabled
                              ? "bg-[#F3F4F6] text-[#9CA3AF] border-black/5 cursor-not-allowed"
                              : active
                                ? "bg-[#008069] text-white border-[#008069]"
                                : "bg-[#F0F2F5] text-[#111B21] border-transparent hover:bg-[#E4E6EB]"
                          }`}
                        >
                          {BLITZ_DECK_LABELS[deckId]}
                          {deckId === "flashcards"
                            ? ` (${flashcards.length})`
                            : ""}
                        </button>
                      );
                    })}
                  </div>
                  {flashcards.length < 2 && (
                    <p className="text-[11px] text-[#667781]">
                      Save 2+ Flashcards to unlock &ldquo;My Flashcards&rdquo; Blitz mode.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startBlitzGame(selectedDeck)}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white font-display font-bold text-[14px] flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <Zap className="w-4 h-4" />
                  Start 60-Second Blitz
                </button>
              </div>
            </section>

            {/* Mode B Card: Term Unscramble */}
            <section className="bg-white rounded-2xl border border-black/8 shadow-sm overflow-hidden">
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#E7F3FF] text-[#1877F2] flex items-center justify-center shrink-0">
                      <Shuffle className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-[15.5px] text-[#111B21]">
                        Term Unscramble
                      </h2>
                      <p className="text-[12px] text-[#54656F]">
                        Unscramble academic vocabulary with hints before 60s runs out
                      </p>
                    </div>
                  </div>
                  {brainBreakState.bestUnscrambleScore > 0 && (
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#FEF08A] text-[#854D0E] text-[11px] font-bold tabular-nums">
                      Best: {brainBreakState.bestUnscrambleScore}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={startUnscrambleGame}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-display font-bold text-[14px] flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Start Term Unscramble
                </button>
              </div>
            </section>
          </>
        )}

        {/* MODE A: ACTIVE 60-SECOND CONCEPT BLITZ */}
        {mode === "blitz_play" && currentBlitzQuestion && (
          <div className="space-y-3">
            {/* Round Telemetry Bar */}
            <div className="bg-white rounded-2xl p-3 border border-black/8 shadow-2xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#E7F8F0] text-[#008069] text-[12px] font-bold tabular-nums">
                  ⏱ {blitzSecondsLeft}s
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#F0F2F5] text-[#111B21] text-[12px] font-bold tabular-nums">
                  Score: {blitzScore}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (blitzAdvanceTimerRef.current) {
                    window.clearTimeout(blitzAdvanceTimerRef.current);
                  }
                  setMode("hub");
                }}
                className="text-[12px] font-semibold text-[#54656F] hover:text-[#111B21] px-2 py-1"
              >
                End Round
              </button>
            </div>

            {/* Question Card */}
            <div className="bg-white rounded-2xl p-4 border border-black/8 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E7F3FF] text-[#1877F2]">
                  {currentBlitzQuestion.subject}
                </span>
                <span className="text-[11.5px] font-medium text-[#667781] tabular-nums">
                  Answer within 5s for +10 pts ⚡
                </span>
              </div>

              <h3 className="font-display font-bold text-[16px] text-[#111B21] leading-snug">
                {currentBlitzQuestion.prompt}
              </h3>

              <div className="space-y-2">
                {currentBlitzQuestion.options.map((opt, idx) => {
                  const isCorrectOpt = idx === currentBlitzQuestion.correctIndex;
                  const isPicked = blitzFeedback?.selectedIdx === idx;
                  let btnStyle =
                    "bg-[#F8FAFC] hover:bg-[#E7F8F0] border-black/10 text-[#111B21]";

                  if (blitzFeedback) {
                    if (isCorrectOpt) {
                      btnStyle =
                        "bg-[#DCFCE7] border-[#16A34A] text-[#14532D] font-semibold";
                    } else if (isPicked && !blitzFeedback.isCorrect) {
                      btnStyle =
                        "bg-[#FEE2E2] border-[#DC2626] text-[#7F1D1D]";
                    } else {
                      btnStyle =
                        "bg-[#F9FAFB] border-black/5 text-[#6B7280] opacity-75";
                    }
                  }

                  return (
                    <button
                      key={`${currentBlitzQuestion.id}_${idx}`}
                      type="button"
                      disabled={Boolean(blitzFeedback)}
                      onClick={() => handleSelectBlitzOption(idx)}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left text-[13.5px] transition-colors flex items-center justify-between gap-2 ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {blitzFeedback && isPicked && (
                        <span className="shrink-0 text-[11.5px] font-bold">
                          {blitzFeedback.isCorrect
                            ? blitzFeedback.points >= 10
                              ? "⚡ +10 Fast!"
                              : "+5 ✓"
                            : "✕"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* MODE A: WHATSAPP-STYLE SCORECARD */}
        {mode === "blitz_result" && (
          <div className="space-y-3" data-testid="blitz-scorecard">
            <div className="bg-[#D9FDD3] rounded-2xl rounded-tr-sm p-4 border border-black/8 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[#008069] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  60-Second Concept Blitz Scorecard
                </span>
                <span className="text-[11px] text-[#54656F] flex items-center gap-1">
                  {formatChatTimestamp(Date.now())}
                  <CheckCheck className="w-3.5 h-3.5 text-[#53BDEB]" />
                </span>
              </div>

              <div className="bg-white/90 rounded-xl p-3.5 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[11px] text-[#667781] font-medium">Score</p>
                  <p className="font-display font-bold text-[22px] text-[#008069] tabular-nums">
                    {blitzScore}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#667781] font-medium">Correct</p>
                  <p className="font-display font-bold text-[22px] text-[#111B21] tabular-nums">
                    {blitzCorrect}/{blitzAttempted}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#667781] font-medium">Fast (+10)</p>
                  <p className="font-display font-bold text-[22px] text-[#D97706] tabular-nums">
                    ⚡ {blitzFastCount}
                  </p>
                </div>
              </div>

              {incomingChallenge && (
                <div className="bg-white/90 rounded-xl px-3 py-2 flex items-center justify-between text-[12.5px]">
                  <span>
                    {blitzScore > incomingChallenge.score
                      ? `🎉 You beat ${incomingChallenge.challenger}'s ${incomingChallenge.score} pts!`
                      : `${incomingChallenge.challenger} scored ${incomingChallenge.score} pts — try again!`}
                  </span>
                  <button
                    type="button"
                    onClick={onDismissIncomingChallenge}
                    className="text-[11px] font-semibold text-[#008069] hover:underline ml-2"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <p className="text-[12px] text-[#3B4A54]">
                Deck: <strong>{deckLabel}</strong> · Personal Best:{" "}
                <strong>{Math.max(blitzScore, brainBreakState.bestBlitzScore)} pts</strong>
              </p>
            </div>

            {challengedPartnerToast && (
              <div className="bg-[#111B21] text-white text-[12.5px] font-medium px-3.5 py-2.5 rounded-xl shadow-md">
                {challengedPartnerToast}
              </div>
            )}

            <div className="bg-white rounded-2xl p-3.5 border border-black/8 shadow-xs space-y-2">
              <button
                type="button"
                onClick={() => setChallengeSheetOpen(true)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white font-display font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
              >
                <Swords className="w-4 h-4" />
                Challenge a Study Partner
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startBlitzGame(selectedDeck)}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#E7F8F0] hover:bg-[#D5F2E4] text-[#008069] text-[13px] font-bold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => setMode("hub")}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#111B21] text-[13px] font-semibold"
                >
                  All Games
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODE B: ACTIVE TERM UNSCRAMBLE */}
        {mode === "unscramble_play" && currentUnscrambleTerm && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl p-3 border border-black/8 shadow-2xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#E7F3FF] text-[#1877F2] text-[12px] font-bold tabular-nums">
                  ⏱ {unscrambleSecondsLeft}s
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#F0F2F5] text-[#111B21] text-[12px] font-bold tabular-nums">
                  Score: {unscrambleScore} ({unscrambleSolved} solved)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMode("hub")}
                className="text-[12px] font-semibold text-[#54656F] hover:text-[#111B21] px-2 py-1"
              >
                End Round
              </button>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-black/8 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E7F8F0] text-[#008069]">
                  {currentUnscrambleTerm.subject}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setScrambledLetters(scrambleWord(currentUnscrambleTerm.word))
                  }
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#008069] hover:underline"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Reshuffle
                </button>
              </div>

              {/* Scrambled Letter Tiles */}
              <div
                className="flex flex-wrap justify-center gap-1.5 py-2"
                data-testid="scrambled-tiles"
              >
                {scrambledLetters.split("").map((char, idx) => (
                  <button
                    key={`${char}_${idx}`}
                    type="button"
                    onClick={() => setUnscrambleGuess((g) => `${g}${char}`)}
                    className="w-8 h-9 rounded-lg bg-[#F0F2F5] hover:bg-[#E7F8F0] border border-black/10 font-display font-bold text-[15px] text-[#111B21] flex items-center justify-center transition-colors"
                  >
                    {char}
                  </button>
                ))}
              </div>

              {/* Hint */}
              <div className="rounded-xl bg-[#FEF9C3]/65 border border-[#FDE047]/60 px-3 py-2 flex items-start gap-2 text-[12.5px] text-[#713F12]">
                <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-[#CA8A04]" />
                <span>{currentUnscrambleTerm.hint}</span>
              </div>

              <form onSubmit={handleSubmitUnscramble} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={unscrambleGuess}
                    onChange={(e) => setUnscrambleGuess(e.target.value)}
                    placeholder="Type the unscrambled term..."
                    aria-label="Unscrambled academic term"
                    className="flex-1 min-h-[44px] rounded-xl border border-black/15 px-3 py-2 text-[14px] uppercase text-[#111B21] placeholder:normal-case placeholder:text-[#667781] focus:outline-none focus:border-[#008069]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[13.5px] font-bold shrink-0"
                  >
                    Check
                  </button>
                </div>

                {unscrambleFeedback && (
                  <p
                    className={`text-[12.5px] font-semibold ${
                      unscrambleFeedback.ok
                        ? "text-[#008069]"
                        : "text-[#DC2626]"
                    }`}
                  >
                    {unscrambleFeedback.message}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setUnscrambleGuess("")}
                    className="text-[12px] font-semibold text-[#54656F] hover:text-[#111B21]"
                  >
                    Clear input
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUnscrambleFeedback(null);
                      advanceUnscrambleWord(unscrambleIndex + 1);
                    }}
                    className="text-[12px] font-semibold text-[#008069] hover:underline"
                  >
                    Skip word →
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODE B: TERM UNSCRAMBLE SCORECARD */}
        {mode === "unscramble_result" && (
          <div className="space-y-3" data-testid="unscramble-scorecard">
            <div className="bg-[#D9FDD3] rounded-2xl rounded-tr-sm p-4 border border-black/8 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[#008069] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  Term Unscramble Scorecard
                </span>
                <span className="text-[11px] text-[#54656F] flex items-center gap-1">
                  {formatChatTimestamp(Date.now())}
                  <CheckCheck className="w-3.5 h-3.5 text-[#53BDEB]" />
                </span>
              </div>

              <div className="bg-white/90 rounded-xl p-3.5 grid grid-cols-2 gap-3 text-center">
                <div>
                  <p className="text-[11px] text-[#667781] font-medium">Score</p>
                  <p className="font-display font-bold text-[22px] text-[#008069] tabular-nums">
                    {unscrambleScore}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#667781] font-medium">
                    Terms Solved
                  </p>
                  <p className="font-display font-bold text-[22px] text-[#111B21] tabular-nums">
                    {unscrambleSolved}
                  </p>
                </div>
              </div>

              <p className="text-[12px] text-[#3B4A54]">
                Personal Best:{" "}
                <strong>
                  {Math.max(unscrambleScore, brainBreakState.bestUnscrambleScore)}{" "}
                  pts
                </strong>
              </p>
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-black/8 shadow-xs grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={startUnscrambleGame}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-[13px] font-bold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setMode("hub")}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#111B21] text-[13px] font-semibold"
              >
                All Games
              </button>
            </div>
          </div>
        )}
      </div>

      {/* HARD POMODORO BREAK LOCK OVERLAY (WHEN TIMER HITS 00:00 OR DAILY LIMIT REACHED) */}
      {status.mode !== "active" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Break Over Lock"
          data-testid="break-over-overlay"
          className="absolute inset-0 top-[56px] z-40 bg-[#EFEAE2]/95 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[380px] bg-white rounded-2xl border border-black/10 shadow-xl p-5 text-center space-y-3.5">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>

            <h2 className="font-display font-bold text-[18px] text-[#111B21] leading-snug">
              ⏰ Break Over! Time to get back to studying 📚
            </h2>

            {status.mode === "cooldown" ? (
              <>
                <div className="rounded-xl bg-[#F0F2F5] p-3 space-y-1">
                  <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#54656F] flex items-center justify-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#008069]" />
                    25-Minute Study Cooldown
                  </p>
                  <p
                    className="font-display font-bold text-[28px] text-[#008069] tabular-nums"
                    data-testid="cooldown-timer-display"
                  >
                    {formatCountdownMmSs(status.cooldownRemainingSec)}
                  </p>
                </div>

                <p className="text-[13px] text-[#54656F] leading-relaxed">
                  Your 3-minute break ended. Stay focused during this 25-minute study session — Brain Break unlocks again once cooldown completes!
                </p>
              </>
            ) : (
              <p className="text-[13px] text-[#54656F] leading-relaxed">
                Break cooldown active. Get back to scanning notes &amp; quizzing!
              </p>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onBack}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white font-display font-bold text-[14px]"
              >
                Back to Studying 📚
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHALLENGE A STUDY PARTNER BOTTOM SHEET */}
      {challengeSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Challenge a Study Partner"
          onClick={() => setChallengeSheetOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col"
          >
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-display font-bold text-[16px]">
                  Challenge a Study Partner ⚔️
                </h2>
                <p className="text-[11.5px] text-white/85">
                  Send your {blitzScore} pts ({deckLabel}) score to beat!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChallengeSheetOpen(false)}
                aria-label="Close partner challenge picker"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-[18px]"
              >
                ×
              </button>
            </div>

            <div className="p-4 space-y-3.5 overflow-y-auto study-scroll">
              {/* Added 1-on-1 Study Partners */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11.5px] font-bold uppercase tracking-wide text-[#54656F]">
                    Your 1-on-1 Study Partners
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddPartnerForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#008069] hover:underline"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {showAddPartnerForm ? "Cancel" : "Add Partner"}
                  </button>
                </div>

                {showAddPartnerForm && (
                  <form
                    onSubmit={handleCreateAndChallengePartner}
                    className="p-3 rounded-xl bg-[#F0F2F5] space-y-2"
                  >
                    <input
                      type="text"
                      required
                      value={newPartnerName}
                      onChange={(e) => setNewPartnerName(e.target.value)}
                      placeholder="Partner name (e.g., Alex)"
                      className="w-full min-h-[38px] rounded-lg border border-black/10 bg-white px-3 text-[13px] focus:outline-none focus:border-[#008069]"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newPartnerSubject}
                        onChange={(e) => setNewPartnerSubject(e.target.value)}
                        placeholder="Subject (e.g., Biology)"
                        className="flex-1 min-h-[38px] rounded-lg border border-black/10 bg-white px-3 text-[13px] focus:outline-none focus:border-[#008069]"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] px-3.5 rounded-lg bg-[#008069] text-white text-[12.5px] font-bold shrink-0"
                      >
                        Add &amp; Challenge
                      </button>
                    </div>
                  </form>
                )}

                {studyPartners.length === 0 ? (
                  <p className="text-[12.5px] text-[#667781] bg-[#F8FAFC] rounded-xl px-3 py-2.5">
                    No 1-on-1 partners added yet — tap <strong>Add Partner</strong> above or pick a Study Group buddy below!
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {studyPartners.map((partner) => (
                      <button
                        key={partner.id}
                        type="button"
                        onClick={() => {
                          onSendPartnerChallenge(partner.id, blitzScore, deckLabel);
                          setChallengeSheetOpen(false);
                          setChallengedPartnerToast(
                            `Challenge sent to ${partner.name}! (${blitzScore} pts)`
                          );
                          window.setTimeout(
                            () => setChallengedPartnerToast(null),
                            2600
                          );
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border border-black/8 hover:bg-[#E7F8F0] flex items-center justify-between gap-2.5 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{ backgroundColor: partner.color }}
                            className="w-9 h-9 rounded-full text-white text-[12px] font-bold flex items-center justify-center shrink-0"
                          >
                            {partner.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-display font-semibold text-[13.5px] text-[#111B21] truncate">
                              {partner.name}
                            </p>
                            <p className="text-[11.5px] text-[#667781] truncate">
                              {partner.subject}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#008069] text-white text-[11.5px] font-bold">
                          <Send className="w-3 h-3" />
                          Challenge
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Group Buddies Quick Pick */}
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-bold uppercase tracking-wide text-[#54656F]">
                  Study Group Buddies
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {DEFAULT_GROUP_BUDDIES.filter((b) => b.id !== "me").map((buddy) => (
                    <a
                      key={buddy.id}
                      href={buildBlitzWhatsAppShareUrl(
                        blitzScore,
                        deckLabel,
                        selectedDeck,
                        origin,
                        buddy.name
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        setChallengeSheetOpen(false);
                        setChallengedPartnerToast(
                          `WhatsApp Blitz challenge ready for ${buddy.name}!`
                        );
                        window.setTimeout(
                          () => setChallengedPartnerToast(null),
                          2600
                        );
                      }}
                      className="p-2 rounded-xl border border-black/8 hover:bg-[#E7F8F0] flex flex-col items-center gap-1 text-center transition-colors"
                    >
                      <span
                        style={{ backgroundColor: buddy.color }}
                        className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center"
                      >
                        {buddy.initials}
                      </span>
                      <span className="text-[12px] font-semibold text-[#111B21]">
                        {buddy.name}
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Share Challenge Link via WhatsApp */}
              <div className="pt-2 border-t border-black/8 flex items-center gap-2">
                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  Share on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyBlitzLink()}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#111B21] text-[12.5px] font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  {copiedChallengeLink ? (
                    <>
                      <Check className="w-4 h-4 text-[#008069]" />
                      <span className="text-[#008069]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
