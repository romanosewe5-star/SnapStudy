import type {
  BlitzDeckId,
  BlitzQuestion,
  BrainBreakState,
  ChatMessage,
  Flashcard,
  IncomingBlitzChallenge,
  StudyPartner,
  UnscrambleTerm,
} from "../types/study";
import { getTodayDateString } from "./studyLogic";

export const BRAIN_BREAK_DURATION_MS = 3 * 60 * 1000; // 180 seconds
export const STUDY_COOLDOWN_DURATION_MS = 25 * 60 * 1000; // 25 minutes
export const BLITZ_ROUND_SECONDS = 60;
export const UNSCRAMBLE_ROUND_SECONDS = 60;
export const FREE_DAILY_BRAIN_BREAK_LIMIT = 1;
export const FAST_ANSWER_THRESHOLD_MS = 5000;
export const BLITZ_FAST_POINTS = 10;
export const BLITZ_STEADY_POINTS = 5;

export interface BrainBreakStatus {
  mode: "active" | "cooldown" | "daily_limit" | "ready";
  breakRemainingSec: number;
  cooldownRemainingSec: number;
  canStart: boolean;
  sessionsUsedToday: number;
}

export const BLITZ_DECK_LABELS: Record<BlitzDeckId, string> = {
  flashcards: "My Flashcards",
  science: "Science",
  math: "Math",
  history: "History",
  logic: "Logic",
};

export const BLITZ_SUBJECT_DECKS: Record<
  Exclude<BlitzDeckId, "flashcards">,
  BlitzQuestion[]
> = {
  science: [
    {
      id: "sci_1",
      subject: "Science",
      prompt: "Which organelle produces most of a cell's ATP energy?",
      options: ["Mitochondria", "Ribosome", "Golgi apparatus", "Lysosome"],
      correctIndex: 0,
    },
    {
      id: "sci_2",
      subject: "Science",
      prompt: "What is the chemical symbol for Sodium?",
      options: ["So", "Na", "Sn", "K"],
      correctIndex: 1,
    },
    {
      id: "sci_3",
      subject: "Science",
      prompt: "Which gas makes up roughly 78% of Earth's atmosphere?",
      options: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"],
      correctIndex: 2,
    },
    {
      id: "sci_4",
      subject: "Science",
      prompt: "What is the pH of pure neutral water at 25°C?",
      options: ["0", "5", "7", "14"],
      correctIndex: 2,
    },
    {
      id: "sci_5",
      subject: "Science",
      prompt: "Newton's Second Law is best expressed by which formula?",
      options: ["E = mc²", "F = ma", "V = IR", "P = W/t"],
      correctIndex: 1,
    },
    {
      id: "sci_6",
      subject: "Science",
      prompt: "Water moves across a semipermeable membrane by:",
      options: ["Osmosis", "Sublimation", "Combustion", "Fermentation"],
      correctIndex: 0,
    },
    {
      id: "sci_7",
      subject: "Science",
      prompt: "Which particle carries a negative electric charge?",
      options: ["Proton", "Neutron", "Electron", "Positron"],
      correctIndex: 2,
    },
    {
      id: "sci_8",
      subject: "Science",
      prompt: "Photosynthesis primarily takes place inside which plant structure?",
      options: ["Vacuole", "Chloroplast", "Nucleolus", "Centriole"],
      correctIndex: 1,
    },
    {
      id: "sci_9",
      subject: "Science",
      prompt: "What SI unit measures electrical resistance?",
      options: ["Volt", "Ampere", "Watt", "Ohm"],
      correctIndex: 3,
    },
    {
      id: "sci_10",
      subject: "Science",
      prompt: "Which blood vessels carry blood away from the heart?",
      options: ["Veins", "Arteries", "Capillaries", "Venules"],
      correctIndex: 1,
    },
  ],
  math: [
    {
      id: "math_1",
      subject: "Math",
      prompt: "What is the derivative of x² with respect to x?",
      options: ["x", "2x", "x²", "2"],
      correctIndex: 1,
    },
    {
      id: "math_2",
      subject: "Math",
      prompt: "What is the sum of interior angles in any triangle?",
      options: ["90°", "180°", "270°", "360°"],
      correctIndex: 1,
    },
    {
      id: "math_3",
      subject: "Math",
      prompt: "Solve for x: 3x - 7 = 14",
      options: ["5", "6", "7", "8"],
      correctIndex: 2,
    },
    {
      id: "math_4",
      subject: "Math",
      prompt: "What is the value of √144 + 5?",
      options: ["15", "17", "19", "21"],
      correctIndex: 1,
    },
    {
      id: "math_5",
      subject: "Math",
      prompt: "Which fraction is equivalent to 37.5%?",
      options: ["3/8", "2/5", "3/10", "5/12"],
      correctIndex: 0,
    },
    {
      id: "math_6",
      subject: "Math",
      prompt: "If a right triangle has legs 6 and 8, what is the hypotenuse?",
      options: ["9", "10", "12", "14"],
      correctIndex: 1,
    },
    {
      id: "math_7",
      subject: "Math",
      prompt: "What is log₁₀(1000)?",
      options: ["2", "3", "4", "10"],
      correctIndex: 1,
    },
    {
      id: "math_8",
      subject: "Math",
      prompt: "What is 15% of 200?",
      options: ["20", "25", "30", "35"],
      correctIndex: 2,
    },
    {
      id: "math_9",
      subject: "Math",
      prompt: "What is the slope of the line y = -4x + 9?",
      options: ["9", "4", "-4", "-9"],
      correctIndex: 2,
    },
    {
      id: "math_10",
      subject: "Math",
      prompt: "What is the only even prime number?",
      options: ["0", "2", "4", "6"],
      correctIndex: 1,
    },
  ],
  history: [
    {
      id: "hist_1",
      subject: "History",
      prompt: "In which year did World War II end?",
      options: ["1942", "1944", "1945", "1948"],
      correctIndex: 2,
    },
    {
      id: "hist_2",
      subject: "History",
      prompt: "Who was the first President of Kenya (1964)?",
      options: [
        "Jomo Kenyatta",
        "Tom Mboya",
        "Daniel arap Moi",
        "Oginga Odinga",
      ],
      correctIndex: 0,
    },
    {
      id: "hist_3",
      subject: "History",
      prompt: "Which ancient civilization built Machu Picchu?",
      options: ["Maya", "Aztec", "Inca", "Olmec"],
      correctIndex: 2,
    },
    {
      id: "hist_4",
      subject: "History",
      prompt: "The Magna Carta was signed in 1215 in which country?",
      options: ["France", "England", "Spain", "Italy"],
      correctIndex: 1,
    },
    {
      id: "hist_5",
      subject: "History",
      prompt: "Which trade route connected China with the Mediterranean world?",
      options: [
        "Amber Road",
        "Silk Road",
        "Spice Passage",
        "Trans-Saharan Trail",
      ],
      correctIndex: 1,
    },
    {
      id: "hist_6",
      subject: "History",
      prompt: "Who invented the movable-type printing press in Europe (~1440)?",
      options: [
        "Johannes Gutenberg",
        "Leonardo da Vinci",
        "Galileo Galilei",
        "Martin Luther",
      ],
      correctIndex: 0,
    },
    {
      id: "hist_7",
      subject: "History",
      prompt: "Which river was central to Ancient Egyptian agriculture?",
      options: ["Tigris", "Euphrates", "Nile", "Jordan"],
      correctIndex: 2,
    },
    {
      id: "hist_8",
      subject: "History",
      prompt: "The Industrial Revolution began in the late 18th century in:",
      options: ["Germany", "Great Britain", "United States", "Japan"],
      correctIndex: 1,
    },
    {
      id: "hist_9",
      subject: "History",
      prompt: "In what year did the Berlin Wall fall?",
      options: ["1985", "1989", "1991", "1993"],
      correctIndex: 1,
    },
    {
      id: "hist_10",
      subject: "History",
      prompt: "Which ship carried the Pilgrims to North America in 1620?",
      options: ["Santa Maria", "Mayflower", "Endeavour", "Beagle"],
      correctIndex: 1,
    },
  ],
  logic: [
    {
      id: "log_1",
      subject: "Logic",
      prompt: "Complete the sequence: 2, 6, 12, 20, 30, ___",
      options: ["38", "40", "42", "44"],
      correctIndex: 2,
    },
    {
      id: "log_2",
      subject: "Logic",
      prompt: "All roses are flowers. Some flowers fade quickly. Therefore:",
      options: [
        "All roses fade quickly",
        "Some roses must fade quickly",
        "No roses fade quickly",
        "Not enough info to know if roses fade",
      ],
      correctIndex: 3,
    },
    {
      id: "log_3",
      subject: "Logic",
      prompt: "Which number does NOT belong: 4, 9, 16, 20, 25?",
      options: ["4", "9", "20", "25"],
      correctIndex: 2,
    },
    {
      id: "log_4",
      subject: "Logic",
      prompt: "If A > B and B > C, which statement MUST be true?",
      options: ["C > A", "A > C", "A = C", "B > A"],
      correctIndex: 1,
    },
    {
      id: "log_5",
      subject: "Logic",
      prompt: "In binary (base-2), what decimal number is 1011?",
      options: ["9", "10", "11", "13"],
      correctIndex: 2,
    },
    {
      id: "log_6",
      subject: "Logic",
      prompt: "If 5 machines take 5 minutes to make 5 parts, how long for 100 machines to make 100 parts?",
      options: ["1 minute", "5 minutes", "20 minutes", "100 minutes"],
      correctIndex: 1,
    },
    {
      id: "log_7",
      subject: "Logic",
      prompt: "Next letter in pattern: A, C, F, J, O, ___",
      options: ["T", "U", "V", "S"],
      correctIndex: 1,
    },
    {
      id: "log_8",
      subject: "Logic",
      prompt: "What is the contrapositive of 'If it rains, the ground gets wet'?",
      options: [
        "If ground is wet, it rained",
        "If it does not rain, ground is dry",
        "If ground is not wet, it did not rain",
        "Rain always causes mud",
      ],
      correctIndex: 2,
    },
    {
      id: "log_9",
      subject: "Logic",
      prompt: "Three friends finish a race. Maya beat Sam, and Sam beat Leo. Who came 2nd?",
      options: ["Maya", "Sam", "Leo", "Tie"],
      correctIndex: 1,
    },
    {
      id: "log_10",
      subject: "Logic",
      prompt: "Complete the Fibonacci sequence: 1, 1, 2, 3, 5, 8, 13, ___",
      options: ["18", "20", "21", "23"],
      correctIndex: 2,
    },
  ],
};

export const UNSCRAMBLE_TERMS: UnscrambleTerm[] = [
  {
    id: "term_1",
    word: "MITOCHONDRIA",
    subject: "Biology",
    hint: "Cell organelle known as the powerhouse that generates ATP.",
  },
  {
    id: "term_2",
    word: "HYPOTHESIS",
    subject: "Science",
    hint: "A testable prediction formed before conducting an experiment.",
  },
  {
    id: "term_3",
    word: "OSMOSIS",
    subject: "Biology",
    hint: "Diffusion of water across a selectively permeable membrane.",
  },
  {
    id: "term_4",
    word: "CATALYST",
    subject: "Chemistry",
    hint: "Substance that speeds up a chemical reaction without being consumed.",
  },
  {
    id: "term_5",
    word: "ALGORITHM",
    subject: "Computer Science",
    hint: "Step-by-step set of rules used to solve a problem or compute output.",
  },
  {
    id: "term_6",
    word: "DERIVATIVE",
    subject: "Math",
    hint: "Calculus measure of instantaneous rate of change or slope.",
  },
  {
    id: "term_7",
    word: "RENAISSANCE",
    subject: "History",
    hint: "14th–17th century European rebirth of art, science, and scholarship.",
  },
  {
    id: "term_8",
    word: "ECOSYSTEM",
    subject: "Biology",
    hint: "Community of living organisms interacting with their physical environment.",
  },
  {
    id: "term_9",
    word: "CHROMOSOME",
    subject: "Genetics",
    hint: "Thread-like DNA structure carrying hereditary genes in the nucleus.",
  },
  {
    id: "term_10",
    word: "PARABOLA",
    subject: "Math",
    hint: "U-shaped symmetrical curve formed by a quadratic equation.",
  },
  {
    id: "term_11",
    word: "ISOTOPE",
    subject: "Chemistry",
    hint: "Atoms of the same element with different numbers of neutrons.",
  },
  {
    id: "term_12",
    word: "VELOCITY",
    subject: "Physics",
    hint: "Speed of an object combined with its direction of motion.",
  },
  {
    id: "term_13",
    word: "HOMEOSTASIS",
    subject: "Biology",
    hint: "Maintenance of a stable internal environment inside an organism.",
  },
  {
    id: "term_14",
    word: "DEMOCRACY",
    subject: "Civics",
    hint: "System of government where citizens exercise power through voting.",
  },
  {
    id: "term_15",
    word: "FRICTION",
    subject: "Physics",
    hint: "Force that resists sliding motion between two touching surfaces.",
  },
  {
    id: "term_16",
    word: "COVALENT",
    subject: "Chemistry",
    hint: "Chemical bond formed when two atoms share pairs of electrons.",
  },
];

export function createInitialBrainBreakState(
  todayIso = getTodayDateString()
): BrainBreakState {
  return {
    date: todayIso,
    sessionsUsedToday: 0,
    activeSessionEndsAt: null,
    cooldownEndsAt: null,
    bestBlitzScore: 0,
    bestUnscrambleScore: 0,
  };
}

export function reconcileBrainBreakState(
  rawState: BrainBreakState | null | undefined,
  now = Date.now(),
  todayIso = getTodayDateString()
): BrainBreakState {
  const base = rawState
    ? { ...rawState }
    : createInitialBrainBreakState(todayIso);

  let sessionsUsedToday =
    base.date === todayIso && typeof base.sessionsUsedToday === "number"
      ? Math.max(0, Math.floor(base.sessionsUsedToday))
      : 0;
  let activeSessionEndsAt =
    typeof base.activeSessionEndsAt === "number"
      ? base.activeSessionEndsAt
      : null;
  let cooldownEndsAt =
    typeof base.cooldownEndsAt === "number" ? base.cooldownEndsAt : null;

  if (activeSessionEndsAt !== null && now >= activeSessionEndsAt) {
    const computedCooldownEnd = activeSessionEndsAt + STUDY_COOLDOWN_DURATION_MS;
    activeSessionEndsAt = null;
    cooldownEndsAt = computedCooldownEnd > now ? computedCooldownEnd : null;
  }

  if (cooldownEndsAt !== null && now >= cooldownEndsAt) {
    cooldownEndsAt = null;
  }

  return {
    date: todayIso,
    sessionsUsedToday,
    activeSessionEndsAt,
    cooldownEndsAt,
    bestBlitzScore:
      typeof base.bestBlitzScore === "number"
        ? Math.max(0, base.bestBlitzScore)
        : 0,
    bestUnscrambleScore:
      typeof base.bestUnscrambleScore === "number"
        ? Math.max(0, base.bestUnscrambleScore)
        : 0,
  };
}

export function getBrainBreakStatus(
  rawState: BrainBreakState | null | undefined,
  _isPro: boolean,
  now = Date.now(),
  todayIso = getTodayDateString()
): BrainBreakStatus {
  const state = reconcileBrainBreakState(rawState, now, todayIso);

  if (state.activeSessionEndsAt !== null && now < state.activeSessionEndsAt) {
    return {
      mode: "active",
      breakRemainingSec: Math.max(
        0,
        Math.ceil((state.activeSessionEndsAt - now) / 1000)
      ),
      cooldownRemainingSec: 0,
      canStart: true,
      sessionsUsedToday: state.sessionsUsedToday,
    };
  }

  if (state.cooldownEndsAt !== null && now < state.cooldownEndsAt) {
    return {
      mode: "cooldown",
      breakRemainingSec: 0,
      cooldownRemainingSec: Math.max(
        0,
        Math.ceil((state.cooldownEndsAt - now) / 1000)
      ),
      canStart: false,
      sessionsUsedToday: state.sessionsUsedToday,
    };
  }

  return {
    mode: "ready",
    breakRemainingSec: Math.round(BRAIN_BREAK_DURATION_MS / 1000),
    cooldownRemainingSec: 0,
    canStart: true,
    sessionsUsedToday: state.sessionsUsedToday,
  };
}

export function startBrainBreakSession(
  rawState: BrainBreakState | null | undefined,
  isPro: boolean,
  now = Date.now(),
  todayIso = getTodayDateString()
): { state: BrainBreakState; started: boolean } {
  const reconciled = reconcileBrainBreakState(rawState, now, todayIso);
  const status = getBrainBreakStatus(reconciled, isPro, now, todayIso);

  if (status.mode === "active") {
    return { state: reconciled, started: true };
  }

  if (status.mode !== "ready") {
    return { state: reconciled, started: false };
  }

  return {
    state: {
      ...reconciled,
      date: todayIso,
      sessionsUsedToday: reconciled.sessionsUsedToday + 1,
      activeSessionEndsAt: now + BRAIN_BREAK_DURATION_MS,
      cooldownEndsAt: null,
    },
    started: true,
  };
}

export function formatCountdownMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function calculateBlitzPoints(
  isCorrect: boolean,
  answerElapsedMs: number
): number {
  if (!isCorrect) return 0;
  return answerElapsedMs <= FAST_ANSWER_THRESHOLD_MS
    ? BLITZ_FAST_POINTS
    : BLITZ_STEADY_POINTS;
}

function shuffleArray<T>(
  items: T[],
  rng: () => number = Math.random
): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const FALLBACK_FLASHCARD_DISTRACTORS = [
  "An enzyme catalyst inside the cell membrane",
  "A constant ratio independent of temperature",
  "The secondary phase of equilibrium decay",
  "A linear vector perpendicular to the plane",
  "An exothermic reaction releasing thermal energy",
];

export function buildBlitzDeck(
  deckId: BlitzDeckId,
  flashcards: Flashcard[],
  rng: () => number = Math.random
): BlitzQuestion[] {
  if (deckId !== "flashcards") {
    return shuffleArray(BLITZ_SUBJECT_DECKS[deckId], rng);
  }

  if (flashcards.length < 2) {
    return [];
  }

  const poolAnswers = flashcards.map((c) => c.answer.trim()).filter(Boolean);

  return shuffleArray(flashcards, rng).map((card, idx) => {
    const correct = card.answer.trim();
    const otherCardAnswers = shuffleArray(
      poolAnswers.filter((a) => a.toLowerCase() !== correct.toLowerCase()),
      rng
    );
    const distractors: string[] = [];
    for (const candidate of [...otherCardAnswers, ...FALLBACK_FLASHCARD_DISTRACTORS]) {
      if (
        candidate.toLowerCase() !== correct.toLowerCase() &&
        !distractors.some((d) => d.toLowerCase() === candidate.toLowerCase())
      ) {
        distractors.push(candidate);
      }
      if (distractors.length >= 3) break;
    }

    const rawOptions = shuffleArray([correct, ...distractors], rng);
    const correctIndex = rawOptions.findIndex((o) => o === correct);
    return {
      id: `fc_blitz_${card.id}_${idx}`,
      subject: card.topic || "My Flashcards",
      prompt: card.question,
      options: rawOptions,
      correctIndex: Math.max(0, correctIndex),
    };
  });
}

export function scrambleWord(
  word: string,
  rng: () => number = Math.random
): string {
  const clean = word.trim().toUpperCase();
  if (clean.length <= 1) return clean;
  const uniqueChars = new Set(clean.split(""));
  if (uniqueChars.size <= 1) return clean;

  for (let attempt = 0; attempt < 12; attempt++) {
    const scrambled = shuffleArray(clean.split(""), rng).join("");
    if (scrambled !== clean) return scrambled;
  }

  return `${clean.slice(1)}${clean[0]}`;
}

export function checkUnscrambledAnswer(
  guess: string,
  targetWord: string
): boolean {
  const normalizedGuess = guess.replace(/\s+/g, "").toUpperCase();
  const normalizedTarget = targetWord.replace(/\s+/g, "").toUpperCase();
  return normalizedGuess.length > 0 && normalizedGuess === normalizedTarget;
}

export function buildBlitzChallengeUrl(
  score: number,
  deckLabel: string,
  deckId: BlitzDeckId,
  origin: string,
  challengerName = "Your Study Partner"
): string {
  const safeOrigin = origin.replace(/\/$/, "");
  const params = new URLSearchParams({
    blitzScore: String(score),
    blitzDeck: deckId,
    blitzDeckLabel: deckLabel,
    blitzFrom: challengerName,
  });
  return `${safeOrigin}/?${params.toString()}`;
}

export function buildBlitzWhatsAppShareUrl(
  score: number,
  deckLabel: string,
  deckId: BlitzDeckId,
  origin: string,
  partnerName?: string
): string {
  const challengeUrl = buildBlitzChallengeUrl(score, deckLabel, deckId, origin);
  const greeting = partnerName ? `Hey ${partnerName}! ` : "";
  const msg = `${greeting}I just scored ${score} pts in SnapStudy's 60-Second Concept Blitz (${deckLabel})! Think you can beat me before the 3-minute Brain Break ends? Tap to play: ${challengeUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function parseBlitzChallengeQueryParams(
  search: string
): IncomingBlitzChallenge | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const scoreRaw = params.get("blitzScore");
  if (!scoreRaw) return null;
  const score = Number(scoreRaw);
  if (!Number.isFinite(score) || score < 0) return null;

  const deckParam = params.get("blitzDeck") ?? "science";
  const deck: BlitzDeckId =
    deckParam === "flashcards" ||
    deckParam === "science" ||
    deckParam === "math" ||
    deckParam === "history" ||
    deckParam === "logic"
      ? deckParam
      : "science";

  const challenger = params.get("blitzFrom")?.trim() || "Your Study Partner";
  return {
    challenger: challenger.slice(0, 40),
    score: Math.round(score),
    deck,
  };
}

const PARTNER_COLORS = ["#008069", "#1877F2", "#0F766E", "#D97706", "#7C3AED"];

export function createStudyPartner(
  name: string,
  subject: string,
  now = Date.now()
): StudyPartner {
  const trimmedName = name.trim().slice(0, 40) || "Study Partner";
  const trimmedSubject = subject.trim().slice(0, 40) || "All Subjects";
  const parts = trimmedName.split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();
  const color = PARTNER_COLORS[now % PARTNER_COLORS.length];

  return {
    id: `partner_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    subject: trimmedSubject,
    initials,
    color,
    createdAt: now,
  };
}

export function createPartnerWelcomeMessage(
  partner: StudyPartner,
  now = Date.now()
): ChatMessage {
  return {
    id: `partner_welcome_${partner.id}_${now}`,
    chatId: partner.id,
    sender: "system",
    text: `Connected 1-on-1 with ${partner.name} (${partner.subject}). Share study notes, send Brain Break Blitz challenges, or ask @SnapStudy together!`,
    timestamp: now,
    reactions: [],
  };
}
