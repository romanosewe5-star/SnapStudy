export type TutorId = "general" | "quiz" | "flashcards" | "eli5";

export type ChatId = TutorId | `group_${string}` | `partner_${string}`;

export type HomeTab = "chats" | "groups" | "updates" | "flashcards" | "starred";

export type StudyMode = "explain" | "quiz" | "summary" | "flashcards";

export type WallpaperId = "beige" | "mint" | "gray";

export interface TutorProfile {
  id: TutorId;
  name: string;
  shortLabel: string;
  roleSummary: string;
  avatarUrl: string;
  initials: string;
  accentColor: string;
  pinned?: boolean;
  verified: boolean;
  placeholder: string;
  defaultGreeting: string;
}

export interface GroupParticipant {
  id: string;
  name: string;
  initials: string;
  color: string;
  avatarUrl?: string;
}

export interface StudyGroup {
  id: `group_${string}`;
  name: string;
  subject: string;
  scheduledAt: number; // epoch ms
  participants: GroupParticipant[];
  createdAt: number;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
  votedByMe?: boolean;
}

export interface StudyPoll {
  question: string;
  options: PollOption[];
}

export interface ChallengeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  total: number;
  isMe?: boolean;
}

export interface QuizChallenge {
  title: string;
  questions: ChallengeQuestion[];
  selectedAnswers: Record<number, number>; // questionIdx -> optionIdx
  submitted: boolean;
  score?: number;
  leaderboard: LeaderboardEntry[];
}

export interface QuotedMessageRef {
  id: string;
  senderName: string;
  snippet: string;
}

export interface StagedImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
  fileName: string;
}

export interface ChatMessage {
  id: string;
  chatId: ChatId;
  sender: "student" | "tutor" | "system";
  senderLabel?: string; // e.g. "Mia", "@SnapStudy", "General Study Tutor 📌"
  text: string;
  timestamp: number;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  quotedMessage?: QuotedMessageRef;
  poll?: StudyPoll;
  challenge?: QuizChallenge;
  mockExam?: MockExam;
  reactions: string[];
  starred?: boolean;
  isError?: boolean;
  retryPayload?: {
    prompt: string;
    chatId: ChatId;
    tutorId: TutorId | "group";
    imageBase64?: string;
    imageMimeType?: string;
    audioBase64?: string;
    audioMimeType?: string;
    quotedText?: string;
  };
  parsedFlashcardCount?: number;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  topic: string;
  createdAt: number;
}

export interface StudyStreak {
  currentStreak: number;
  todayScans: number;
  totalScans: number;
  lastActiveDate: string;
}

export interface StatusSlide {
  id: string;
  title: string;
  body: string;
  highlight?: string;
  bgGradient: string;
  timestampLabel: string;
}

export interface StatusChannel {
  id: string;
  title: string;
  subtitle: string;
  avatarUrl?: string;
  badgeText?: string;
  ringColor: "green" | "muted";
  slides: StatusSlide[];
}

export interface DailyUsageState {
  date: string; // YYYY-MM-DD
  count: number;
}

export interface ProEntitlementState {
  isPro: boolean;
  activatedAt?: number;
  planLabel?: string;
}

export interface MockExamQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  marks: number;
}

export interface MockExam {
  title: string;
  subject: string;
  totalMarks: number;
  questions: MockExamQuestion[];
  selectedAnswers: Record<number, number>;
  submitted: boolean;
  score?: number;
  createdAt: number;
}

export interface PdfExportUsageState {
  count: number;
}

export type ProUpgradeReason =
  | "mock_exam"
  | "pdf_limit"
  | "manual";

export interface StudyPartner {
  id: `partner_${string}`;
  name: string;
  subject: string;
  initials: string;
  color: string;
  avatarUrl?: string;
  bestBlitzScore?: number;
  createdAt: number;
}

export interface BrainBreakState {
  date: string; // YYYY-MM-DD
  sessionsUsedToday: number;
  activeSessionEndsAt: number | null;
  cooldownEndsAt: number | null;
  bestBlitzScore: number;
  bestUnscrambleScore: number;
}

export type BlitzDeckId = "flashcards" | "science" | "math" | "history" | "logic";

export interface BlitzQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  subject: string;
}

export interface UnscrambleTerm {
  id: string;
  word: string;
  subject: string;
  hint: string;
}

export interface IncomingBlitzChallenge {
  challenger: string;
  score: number;
  deck: BlitzDeckId;
}
