import type {
  ChallengeQuestion,
  ChatId,
  ChatMessage,
  DailyUsageState,
  Flashcard,
  GroupParticipant,
  LeaderboardEntry,
  MockExam,
  PdfExportUsageState,
  ProEntitlementState,
  QuizChallenge,
  StatusChannel,
  StudyGroup,
  StudyMode,
  StudyPoll,
  StudyStreak,
  TutorId,
  TutorProfile,
  WallpaperId,
} from "../types/study";

export const TUTORS: TutorProfile[] = [
  {
    id: "general",
    name: "General Study Tutor 📌",
    shortLabel: "General Study Tutor",
    roleSummary: "All-subject note scanner & step-by-step coach",
    avatarUrl: "/src/assets/images/snapstudy_tutor_avatar_1797069725982.jpg",
    initials: "GS",
    accentColor: "#008069",
    pinned: true,
    verified: true,
    placeholder: "Message",
    defaultGreeting:
      "Hey! Send a photo of your handwritten notes, textbook page, or homework problem — or ask anything below. I'll break it down step-by-step!",
  },
  {
    id: "quiz",
    name: "Quiz Master 📝",
    shortLabel: "Quiz Master",
    roleSummary: "5-question multiple-choice practice tests",
    avatarUrl: "/src/assets/images/tutor_quiz_master_1797071908647.jpg",
    initials: "QM",
    accentColor: "#1877F2",
    pinned: true,
    verified: true,
    placeholder: "Topic or note photo for a 5-Q quiz...",
    defaultGreeting:
      "Ready to test yourself? Drop a photo of your study notes or name a topic and I'll generate a 5-question multiple-choice practice test with an answer key!",
  },
  {
    id: "flashcards",
    name: "Flashcard Maker 🗂️",
    shortLabel: "Flashcard Maker",
    roleSummary: "Turns notes into tap-to-flip Q&A cards",
    avatarUrl: "/src/assets/images/tutor_flashcard_maker_1797071909661.jpg",
    initials: "FM",
    accentColor: "#0F766E",
    pinned: true,
    verified: true,
    placeholder: "Notes or topic for flashcards...",
    defaultGreeting:
      "Snap a page or type a chapter topic! Every Q&A pair I generate here is automatically added to your interactive Flashcards deck.",
  },
  {
    id: "eli5",
    name: "ELI5 Simple Explainer 💡",
    shortLabel: "ELI5 Explainer",
    roleSummary: "Tough topics explained with real analogies",
    avatarUrl: "/src/assets/images/tutor_eli5_explainer_1797071908486.jpg",
    initials: "EL",
    accentColor: "#D97706",
    pinned: true,
    verified: true,
    placeholder: "What confusing topic should we simplify?",
    defaultGreeting:
      "Confused by dense textbook jargon? Send a screenshot or ask me what's tripping you up—I'll explain it using everyday analogies!",
  },
];

export const DEFAULT_GROUP_BUDDIES: GroupParticipant[] = [
  { id: "me", name: "You", initials: "YO", color: "#008069" },
  {
    id: "mia",
    name: "Mia",
    initials: "MI",
    color: "#1877F2",
    avatarUrl: "/src/assets/images/tutor_flashcard_maker_1797071909661.jpg",
  },
  {
    id: "liam",
    name: "Liam",
    initials: "LI",
    color: "#0F766E",
    avatarUrl: "/src/assets/images/tutor_quiz_master_1797071908647.jpg",
  },
  {
    id: "noah",
    name: "Noah",
    initials: "NO",
    color: "#D97706",
    avatarUrl: "/src/assets/images/tutor_eli5_explainer_1797071908486.jpg",
  },
];

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "🙏", "🔥"] as const;

export const COMPOSER_EMOJIS = [
  "📝",
  "📚",
  "💡",
  "🧠",
  "🔬",
  "📐",
  "🧪",
  "✅",
  "❓",
  "🔥",
  "👍",
  "🙏",
  "🎯",
  "⚡",
  "📌",
  "🗂️",
] as const;

export interface WallpaperOption {
  id: WallpaperId;
  label: string;
  previewBg: string;
  className: string;
}

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: "beige",
    label: "Classic Beige",
    previewBg: "#EFEAE2",
    className: "wallpaper-beige",
  },
  {
    id: "mint",
    label: "Soft Mint",
    previewBg: "#E3F5EA",
    className: "wallpaper-mint",
  },
  {
    id: "gray",
    label: "Light Gray",
    previewBg: "#ECEEF1",
    className: "wallpaper-gray",
  },
];

export const SAMPLE_BIOLOGY_IMAGE_URL =
  "/src/assets/images/sample_biology_notes_1797069727712.jpg";

export const FREE_SAMPLE_PDF_LIMIT = 1;
export const PRO_ACTIVATION_CODE = "ROMANO2026";
export const PRO_PAYMENT_URL = "https://paystack.com/pay/snapstudy-pro";

export const STANDARD_STUDY_MODES: Array<{
  id: StudyMode;
  label: string;
  shortLabel: string;
}> = [
  { id: "explain", label: "Explain / Solve", shortLabel: "Explain / Solve" },
  { id: "quiz", label: "5-Question Practice Quiz", shortLabel: "5-Q Quiz" },
  { id: "summary", label: "Bullet Summary", shortLabel: "Bullet Summary" },
  { id: "flashcards", label: "Flashcard Maker", shortLabel: "Flashcards" },
];

export const STORAGE_KEYS = {
  chats: "snapstudy_wa_chats_v3",
  unread: "snapstudy_wa_unread_v3",
  groups: "snapstudy_wa_groups_v3",
  flashcards: "snapstudy_wa_flashcards_v3",
  streak: "snapstudy_wa_streak_v3",
  wallpaper: "snapstudy_wa_wallpaper_v3",
  dailyUsage: "snapstudy_wa_usage_v3",
  pro: "snapstudy_wa_pro_v3",
  brainBreak: "snapstudy_wa_brain_break_v3",
  studyPartners: "snapstudy_wa_partners_v3",
  pdfExports: "snapstudy_wa_pdf_exports_v3",
} as const;

export function isTutorId(id: string): id is TutorId {
  return id === "general" || id === "quiz" || id === "flashcards" || id === "eli5";
}

export function getTutorById(id: TutorId): TutorProfile {
  return TUTORS.find((t) => t.id === id) ?? TUTORS[0];
}

export function getWallpaperById(id: WallpaperId): WallpaperOption {
  return WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];
}

export function createDefaultStudyGroups(now = Date.now()): StudyGroup[] {
  return [
    {
      id: "group_bio_squad",
      name: "Biology Revision Squad",
      subject: "Biology",
      scheduledAt: now + 45 * 60 * 1000,
      participants: DEFAULT_GROUP_BUDDIES,
      createdAt: now - 3600 * 1000,
    },
  ];
}

export function createDefaultGroupMessages(
  group: StudyGroup,
  now = Date.now()
): ChatMessage[] {
  if (group.id === "group_bio_squad") {
    return [
      {
        id: "bio_sys_1",
        chatId: group.id,
        sender: "system",
        text: `Welcome to ${group.name} (${group.subject})! Mention @SnapStudy or attach a note photo anytime for the AI Tutor to jump in.`,
        timestamp: now - 40 * 60 * 1000,
        reactions: [],
      },
      {
        id: "bio_mia_1",
        chatId: group.id,
        sender: "tutor",
        senderLabel: "Mia",
        text: "Hey squad! Ready for tonight's session? Vote below on what we should tackle first 👇",
        timestamp: now - 25 * 60 * 1000,
        reactions: ["👍"],
      },
      {
        id: "bio_poll_1",
        chatId: group.id,
        sender: "tutor",
        senderLabel: "Mia",
        text: "",
        timestamp: now - 24 * 60 * 1000,
        reactions: [],
        poll: {
          question: "What topic are we revising tonight?",
          options: [
            { id: "opt_1", label: "Cellular Respiration & ATP", votes: 2 },
            { id: "opt_2", label: "Mitosis & Meiosis", votes: 1 },
            { id: "opt_3", label: "Photosynthesis Light Reactions", votes: 0 },
          ],
        },
      },
    ];
  }

  return [
    {
      id: `grp_welcome_${group.id}_${now}`,
      chatId: group.id,
      sender: "system",
      text: `Created "${group.name}" (${group.subject}). Invite friends with your WhatsApp link, create polls or quiz challenges, or type @SnapStudy to ask the AI tutor together!`,
      timestamp: now,
      reactions: [],
    },
  ];
}

export function createInitialChatsMap(
  now = Date.now(),
  groups: StudyGroup[] = createDefaultStudyGroups(now)
): Record<ChatId, ChatMessage[]> {
  const map: Record<string, ChatMessage[]> = {
    general: [
      {
        id: "init_general",
        chatId: "general",
        sender: "tutor",
        senderLabel: TUTORS[0].name,
        text: TUTORS[0].defaultGreeting,
        timestamp: now - 1000 * 60 * 12,
        reactions: [],
      },
    ],
    quiz: [
      {
        id: "init_quiz",
        chatId: "quiz",
        sender: "tutor",
        senderLabel: TUTORS[1].name,
        text: TUTORS[1].defaultGreeting,
        timestamp: now - 1000 * 60 * 35,
        reactions: [],
      },
    ],
    flashcards: [
      {
        id: "init_flashcards",
        chatId: "flashcards",
        sender: "tutor",
        senderLabel: TUTORS[2].name,
        text: TUTORS[2].defaultGreeting,
        timestamp: now - 1000 * 60 * 50,
        reactions: [],
      },
    ],
    eli5: [
      {
        id: "init_eli5",
        chatId: "eli5",
        sender: "tutor",
        senderLabel: TUTORS[3].name,
        text: TUTORS[3].defaultGreeting,
        timestamp: now - 1000 * 60 * 90,
        reactions: [],
      },
    ],
  };

  for (const grp of groups) {
    map[grp.id] = createDefaultGroupMessages(grp, now);
  }

  return map as Record<ChatId, ChatMessage[]>;
}

export function createInitialUnreadMap(
  groups: StudyGroup[] = createDefaultStudyGroups()
): Record<string, number> {
  const map: Record<string, number> = {
    general: 1,
    quiz: 0,
    flashcards: 0,
    eli5: 0,
  };
  for (const grp of groups) {
    map[grp.id] = grp.id === "group_bio_squad" ? 2 : 0;
  }
  return map;
}

export function formatSessionCountdown(
  scheduledAt: number,
  now = Date.now()
): { label: string; status: "live" | "soon" | "upcoming" | "past" } {
  const diffMs = scheduledAt - now;
  const diffMins = Math.round(diffMs / 60000);

  if (diffMins <= 5 && diffMins >= -60) {
    return { label: "LIVE NOW", status: "live" };
  }
  if (diffMins < -60) {
    return { label: "Ended", status: "past" };
  }
  if (diffMins < 60) {
    return { label: `Starts in ${diffMins}m`, status: "soon" };
  }
  const hours = Math.floor(diffMins / 60);
  const remMins = diffMins % 60;
  if (hours < 24) {
    return {
      label: remMins > 0 ? `Starts in ${hours}h ${remMins}m` : `Starts in ${hours}h`,
      status: hours <= 2 ? "soon" : "upcoming",
    };
  }
  const days = Math.floor(hours / 24);
  return { label: `Starts in ${days}d`, status: "upcoming" };
}

export function formatScheduledDateTime(scheduledAt: number): string {
  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function buildRoomJoinUrl(group: StudyGroup, origin: string): string {
  const safeOrigin = origin.replace(/\/$/, "");
  const params = new URLSearchParams({
    join: group.name,
    subject: group.subject,
  });
  return `${safeOrigin}/?${params.toString()}`;
}

export function buildWhatsAppInviteUrl(group: StudyGroup, origin: string): string {
  const joinUrl = buildRoomJoinUrl(group, origin);
  const when = formatScheduledDateTime(group.scheduledAt);
  const message = `Join my SnapStudy session "${group.name}" (${group.subject}) scheduled for ${when}! Tap to enter the study group & live quiz room: ${joinUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function parseJoinQueryParams(
  search: string
): { groupName: string; subject: string } | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const join = params.get("join")?.trim();
  if (!join) return null;
  const subject = params.get("subject")?.trim() || "General Studies";
  return {
    groupName: join.slice(0, 60),
    subject: subject.slice(0, 40),
  };
}

export function voteOnPoll(poll: StudyPoll, optionId: string): StudyPoll {
  const clicked = poll.options.find((o) => o.id === optionId);
  if (!clicked) return poll;

  const alreadySelected = Boolean(clicked.votedByMe);
  return {
    ...poll,
    options: poll.options.map((opt) => {
      if (opt.id === optionId) {
        return alreadySelected
          ? { ...opt, votes: Math.max(0, opt.votes - 1), votedByMe: false }
          : { ...opt, votes: opt.votes + 1, votedByMe: true };
      }
      if (opt.votedByMe && !alreadySelected) {
        return { ...opt, votes: Math.max(0, opt.votes - 1), votedByMe: false };
      }
      return opt;
    }),
  };
}

export function createSampleChallengeLeaderboard(
  myScore: number,
  total: number,
  playerName = "You"
): LeaderboardEntry[] {
  const entries: LeaderboardEntry[] = [
    { name: playerName, score: myScore, total, isMe: true },
    { name: "Mia", score: Math.max(1, Math.min(total, total - 1)), total },
    { name: "Liam", score: Math.max(1, Math.min(total, Math.ceil(total * 0.6))), total },
    { name: "Noah", score: Math.max(0, Math.min(total, Math.floor(total * 0.6))), total },
  ];
  return entries.sort((a, b) => b.score - a.score || (a.isMe ? -1 : 1));
}

export function submitChallengeAnswers(
  challenge: QuizChallenge,
  selectedAnswers: Record<number, number>,
  playerName = "You"
): QuizChallenge {
  const total = challenge.questions.length;
  let score = 0;
  challenge.questions.forEach((q, idx) => {
    if (selectedAnswers[idx] === q.correctIndex) {
      score += 1;
    }
  });
  return {
    ...challenge,
    selectedAnswers,
    submitted: true,
    score,
    leaderboard: createSampleChallengeLeaderboard(score, total, playerName),
  };
}

export function shouldTriggerGroupAi(promptText: string, hasImage: boolean): boolean {
  if (hasImage) return true;
  return /@snapstudy\b/i.test(promptText);
}

export function parseMcqFromText(
  rawText: string,
  fallbackTitle = "Group Quiz Challenge"
): QuizChallenge | null {
  if (!rawText) return null;
  const lines = rawText.split(/\r?\n/).map((l) => l.trim());
  const questions: ChallengeQuestion[] = [];

  let currentQ: string | null = null;
  let currentOpts: string[] = [];
  const answerMap: Record<number, { letterIdx: number; explanation: string }> = {};

  for (const line of lines) {
    // Check answer key lines like "1. B - explanation" or "1) **C**: explanation"
    const keyMatch = line.match(
      /^(\d+)[.)]\s*(?:\*{0,2})([A-D])(?:\*{0,2})\b(?:\s*[-:–—]\s*(.*))?$/i
    );
    if (keyMatch && questions.length > 0) {
      const qNum = Number(keyMatch[1]);
      const letterIdx = keyMatch[2].toUpperCase().charCodeAt(0) - 65;
      answerMap[qNum - 1] = {
        letterIdx,
        explanation: keyMatch[3]?.replace(/\*\*/g, "").trim() || "",
      };
      continue;
    }

    const qStart = line.match(/^(?:\*{0,2})(?:Q(?:uestion)?\s*)?(\d+)[.)]\s+(.*)$/i);
    if (qStart && !/answer\s*key/i.test(line)) {
      if (currentQ && currentOpts.length >= 2) {
        questions.push({
          question: currentQ,
          options: currentOpts.slice(0, 4),
          correctIndex: 0,
          explanation: "Review the answer key above.",
        });
      }
      currentQ = qStart[2].replace(/\*\*/g, "").trim();
      currentOpts = [];
      continue;
    }

    const optMatch = line.match(/^(?:\*{0,2})([A-D])[.)]\s+(.*)$/);
    if (optMatch && currentQ) {
      currentOpts.push(optMatch[2].replace(/\*\*/g, "").trim());
    }
  }

  if (currentQ && currentOpts.length >= 2) {
    questions.push({
      question: currentQ,
      options: currentOpts.slice(0, 4),
      correctIndex: 0,
      explanation: "Review the answer key above.",
    });
  }

  if (questions.length < 2) return null;

  const finalized = questions.slice(0, 5).map((q, idx) => {
    const key = answerMap[idx];
    return {
      ...q,
      correctIndex:
        key && key.letterIdx >= 0 && key.letterIdx < q.options.length
          ? key.letterIdx
          : 0,
      explanation: key?.explanation || q.explanation,
    };
  });

  return {
    title: fallbackTitle,
    questions: finalized,
    selectedAnswers: {},
    submitted: false,
    leaderboard: [],
  };
}

export function getTodayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getPreviousDateString(todayIso: string): string {
  const [y, m, d] = todayIso.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getTodayDateString(dt);
}

export function createInitialStreak(todayIso = getTodayDateString()): StudyStreak {
  return {
    currentStreak: 1,
    todayScans: 0,
    totalScans: 0,
    lastActiveDate: todayIso,
  };
}

export function recordStudyActivity(
  streak: StudyStreak,
  todayIso = getTodayDateString()
): StudyStreak {
  if (streak.lastActiveDate === todayIso) {
    return {
      currentStreak: Math.max(1, streak.currentStreak),
      todayScans: streak.todayScans + 1,
      totalScans: streak.totalScans + 1,
      lastActiveDate: todayIso,
    };
  }

  const yesterdayIso = getPreviousDateString(todayIso);
  const continued = streak.lastActiveDate === yesterdayIso;
  return {
    currentStreak: continued ? streak.currentStreak + 1 : 1,
    todayScans: 1,
    totalScans: streak.totalScans + 1,
    lastActiveDate: todayIso,
  };
}

export function parseFlashcards(
  rawText: string,
  topic = "Study Notes",
  now = Date.now()
): Flashcard[] {
  if (!rawText || typeof rawText !== "string") {
    return [];
  }

  const lines = rawText.split(/\r?\n/);
  const cards: Flashcard[] = [];

  let currentQuestion: string[] = [];
  let currentAnswer: string[] = [];
  let activeField: "q" | "a" | null = null;

  const qPrefixRegex =
    /^\s*(?:[-*]|\d+[.)])?\s*(?:\*{1,2})?Q(?:\*{1,2})?\s*:\s*(?:\*{1,2})?(.*)$/i;
  const aPrefixRegex =
    /^\s*(?:[-*]|\d+[.)])?\s*(?:\*{1,2})?A(?:\*{1,2})?\s*:\s*(?:\*{1,2})?(.*)$/i;

  const cleanText = (parts: string[]): string =>
    parts
      .join("\n")
      .replace(/^\*{1,2}|\*{1,2}$/g, "")
      .trim();

  const flushCard = () => {
    const q = cleanText(currentQuestion);
    const a = cleanText(currentAnswer);
    if (q.length > 0 && a.length > 0) {
      cards.push({
        id: `fc_${now}_${cards.length + 1}_${Math.random().toString(36).slice(2, 7)}`,
        question: q,
        answer: a,
        topic: topic.trim() || "Study Notes",
        createdAt: now,
      });
    }
    currentQuestion = [];
    currentAnswer = [];
    activeField = null;
  };

  for (const line of lines) {
    const qMatch = line.match(qPrefixRegex);
    if (qMatch) {
      if (currentQuestion.length > 0 && currentAnswer.length > 0) {
        flushCard();
      } else if (currentQuestion.length > 0 && currentAnswer.length === 0) {
        currentQuestion = [];
      }
      activeField = "q";
      const firstLine = qMatch[1]?.trim() ?? "";
      if (firstLine) currentQuestion.push(firstLine);
      continue;
    }

    const aMatch = line.match(aPrefixRegex);
    if (aMatch && (activeField === "q" || currentQuestion.length > 0)) {
      activeField = "a";
      const firstLine = aMatch[1]?.trim() ?? "";
      if (firstLine) currentAnswer.push(firstLine);
      continue;
    }

    if (activeField === "q" && line.trim().length > 0) {
      currentQuestion.push(line.trim());
    } else if (activeField === "a" && line.trim().length > 0) {
      currentAnswer.push(line.trim());
    }
  }

  flushCard();
  return cards;
}

export function toggleReactionOnList(reactions: string[], emoji: string): string[] {
  if (reactions.includes(emoji)) {
    return reactions.filter((r) => r !== emoji);
  }
  return [...reactions, emoji];
}

export function formatChatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatSavedDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const datePart = date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${datePart} · ${formatChatTimestamp(timestamp)}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function buildMessagePreview(message: ChatMessage | undefined): string {
  if (!message) return "Tap to start studying";
  if (message.poll) {
    return `📊 Poll: ${message.poll.question}`;
  }
  if (message.mockExam) {
    return `📝 Mock Exam: ${message.mockExam.title} (${message.mockExam.questions.length} Qs)`;
  }
  if (message.challenge) {
    return `🏆 Quiz Challenge: ${message.challenge.title}`;
  }
  if (message.audioDataUrl) {
    return `🎤 Voice note (${formatDuration(message.audioDurationSec ?? 0)})`;
  }
  if (message.imageDataUrl && !message.text) {
    return "📷 Photo of study notes";
  }
  const singleLine = message.text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const prefix = message.imageDataUrl ? "📷 " : "";
  const combined = `${prefix}${singleLine}`;
  return combined.length > 56 ? `${combined.slice(0, 54)}…` : combined;
}

export function filterTutorsBySearch(
  tutors: TutorProfile[],
  chatsById: Record<string, ChatMessage[]>,
  query: string
): TutorProfile[] {
  const q = query.trim().toLowerCase();
  if (!q) return tutors;
  return tutors.filter((tutor) => {
    if (
      tutor.name.toLowerCase().includes(q) ||
      tutor.roleSummary.toLowerCase().includes(q)
    ) {
      return true;
    }
    const msgs = chatsById[tutor.id] ?? [];
    return msgs.some((m) => m.text.toLowerCase().includes(q));
  });
}

export function filterGroupsBySearch(
  groups: StudyGroup[],
  chatsById: Record<string, ChatMessage[]>,
  query: string
): StudyGroup[] {
  const q = query.trim().toLowerCase();
  if (!q) return groups;
  return groups.filter((group) => {
    if (
      group.name.toLowerCase().includes(q) ||
      group.subject.toLowerCase().includes(q)
    ) {
      return true;
    }
    const msgs = chatsById[group.id] ?? [];
    return msgs.some(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        (m.poll?.question.toLowerCase().includes(q) ?? false) ||
        (m.challenge?.title.toLowerCase().includes(q) ?? false)
    );
  });
}

export function formatChatAsTxt(
  chatName: string,
  messages: ChatMessage[]
): string {
  const header = `SnapStudy Chat Export — ${chatName}\nExported ${formatSavedDateTime(Date.now())}\n${"=".repeat(44)}\n\n`;
  const lines = messages
    .filter((m) => !m.isError)
    .map((m) => {
      const who =
        m.sender === "student" ? "You" : m.senderLabel || chatName;
      const time = formatSavedDateTime(m.timestamp);
      const attach = m.imageDataUrl
        ? "[Photo Attached] "
        : m.audioDataUrl
          ? "[Voice Note] "
          : m.poll
            ? `[Poll: ${m.poll.question}] `
            : m.challenge
              ? `[Quiz Challenge: ${m.challenge.title}] `
              : "";
      const quote = m.quotedMessage
        ? `> Replying to ${m.quotedMessage.senderName}: "${m.quotedMessage.snippet}"\n`
        : "";
      return `[${time}] ${who}:\n${quote}${attach}${m.text}\n`;
    });
  return `${header}${lines.join("\n")}`;
}

export function deriveFlashcardTopic(prompt: string, hasImage: boolean): string {
  const trimmed = prompt.trim();
  if (trimmed.length > 0) {
    const singleLine = trimmed.replace(/\s+/g, " ");
    return singleLine.length > 42 ? `${singleLine.slice(0, 40)}…` : singleLine;
  }
  return hasImage ? "Scanned Study Notes" : "Study Session";
}

export function buildStatusChannels(
  streak: StudyStreak,
  flashcardCount: number,
  starredCount: number
): StatusChannel[] {
  return [
    {
      id: "my_streak",
      title: "My Study Streak",
      subtitle: `${streak.currentStreak}-day streak · ${streak.todayScans} scans today`,
      avatarUrl: "/src/assets/images/snapstudy_tutor_avatar_1797069725982.jpg",
      badgeText: `${streak.currentStreak}d`,
      ringColor: "green",
      slides: [
        {
          id: "streak_1",
          title: `🔥 ${streak.currentStreak}-Day Study Streak`,
          body: `You've scanned or asked ${streak.todayScans} study question${streak.todayScans === 1 ? "" : "s"} today (${streak.totalScans} total across SnapStudy).`,
          highlight: "Keep the streak alive by snapping one page of notes each day!",
          bgGradient: "from-[#008069] via-[#005C4B] to-[#0B3B34]",
          timestampLabel: "Today",
        },
        {
          id: "streak_2",
          title: "📊 Your Study Vault",
          body: `You currently have ${flashcardCount} active flashcards in your deck and ${starredCount} starred tutor explanations.`,
          highlight:
            "Tip: Share a quiz challenge inside a Study Group to test your friends!",
          bgGradient: "from-[#0F5132] via-[#008069] to-[#198754]",
          timestampLabel: "Progress",
        },
      ],
    },
    {
      id: "daily_tips",
      title: "Daily Study Tips",
      subtitle: "Active Recall · Group Quizzing",
      avatarUrl: "/src/assets/images/tutor_flashcard_maker_1797071909661.jpg",
      ringColor: "green",
      slides: [
        {
          id: "tip_1",
          title: "Tip 1: Test Before You Re-Read",
          body: "Send a photo of your notes to Quiz Master 📝 or launch a Group Quiz Challenge before rereading passively.",
          highlight: "Active recall doubles long-term retention.",
          bgGradient: "from-[#1877F2] via-[#1256B5] to-[#0A3470]",
          timestampLabel: "Study Tip 1 of 3",
        },
        {
          id: "tip_2",
          title: "Tip 2: @SnapStudy in Groups",
          body: "Mention @SnapStudy or snap a textbook diagram inside any friend Study Group to get an instant group-wide breakdown.",
          highlight: "Revise faster together.",
          bgGradient: "from-[#0F766E] via-[#115E59] to-[#134E4A]",
          timestampLabel: "Study Tip 2 of 3",
        },
        {
          id: "tip_3",
          title: "Tip 3: Teach It Back in ELI5",
          body: "Record a quick voice question to ELI5 Simple Explainer 💡 and verify your mental model with simple analogies.",
          highlight: "The Feynman Technique in your pocket.",
          bgGradient: "from-[#B45309] via-[#92400E] to-[#78350F]",
          timestampLabel: "Study Tip 3 of 3",
        },
      ],
    },
  ];
}

export function createInitialProState(): ProEntitlementState {
  return { isPro: false };
}

export function createInitialDailyUsage(
  todayIso = getTodayDateString()
): DailyUsageState {
  return { date: todayIso, count: 0 };
}

export function normalizeDailyUsage(
  usage: DailyUsageState | null | undefined,
  todayIso = getTodayDateString()
): DailyUsageState {
  if (!usage || usage.date !== todayIso || typeof usage.count !== "number") {
    return { date: todayIso, count: 0 };
  }
  return {
    date: todayIso,
    count: Math.max(0, Math.floor(usage.count)),
  };
}

export function getRemainingFreeScans(): number {
  return Number.POSITIVE_INFINITY;
}

export function canSendAiScan(): boolean {
  return true;
}

export function incrementDailyUsage(
  usage: DailyUsageState | null | undefined,
  todayIso = getTodayDateString()
): DailyUsageState {
  const normalized = normalizeDailyUsage(usage, todayIso);
  return {
    date: todayIso,
    count: normalized.count + 1,
  };
}

export function canCreateAnotherGroup(): boolean {
  return true;
}

export function createInitialPdfUsage(): PdfExportUsageState {
  return { count: 0 };
}

export function normalizePdfUsage(
  usage: PdfExportUsageState | null | undefined
): PdfExportUsageState {
  if (!usage || typeof usage.count !== "number" || !Number.isFinite(usage.count)) {
    return { count: 0 };
  }
  return { count: Math.max(0, Math.floor(usage.count)) };
}

export function getRemainingFreePdfExports(
  usage: PdfExportUsageState | null | undefined,
  isPro: boolean
): number {
  if (isPro) return Number.POSITIVE_INFINITY;
  const normalized = normalizePdfUsage(usage);
  return Math.max(0, FREE_SAMPLE_PDF_LIMIT - normalized.count);
}

export function canDownloadPdf(
  usage: PdfExportUsageState | null | undefined,
  isPro: boolean
): boolean {
  return getRemainingFreePdfExports(usage, isPro) > 0;
}

export function incrementPdfUsage(
  usage: PdfExportUsageState | null | undefined
): PdfExportUsageState {
  const normalized = normalizePdfUsage(usage);
  return { count: normalized.count + 1 };
}

export function canGenerateMockExam(isPro: boolean): boolean {
  return Boolean(isPro);
}

export function submitMockExamAnswers(
  exam: MockExam,
  selectedAnswers: Record<number, number>
): MockExam {
  let score = 0;
  exam.questions.forEach((q, idx) => {
    if (selectedAnswers[idx] === q.correctIndex) {
      score += q.marks || 1;
    }
  });
  return {
    ...exam,
    selectedAnswers,
    submitted: true,
    score,
  };
}

export function validateProActivationCode(code: string): boolean {
  return code.trim().toUpperCase() === PRO_ACTIVATION_CODE;
}

export function safeReadStorage<T>(
  storage: Pick<Storage, "getItem"> | undefined | null,
  key: string,
  fallback: T
): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWriteStorage<T>(
  storage: Pick<Storage, "setItem"> | undefined | null,
  key: string,
  value: T
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
