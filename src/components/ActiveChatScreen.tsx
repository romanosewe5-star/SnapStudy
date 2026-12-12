import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  CalendarClock,
  Camera,
  CheckCheck,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Crown,
  FileDown,
  GraduationCap,
  Image as ImageIcon,
  Mic,
  MoreVertical,
  Paperclip,
  Pause,
  Play,
  RefreshCw,
  Reply,
  Search,
  Send,
  Smile,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type {
  ChatMessage,
  MockExam,
  ProUpgradeReason,
  QuotedMessageRef,
  StagedImage,
  StudyGroup,
  StudyMode,
  StudyPartner,
  StudyPoll,
  TutorProfile,
  WallpaperId,
} from "../types/study";
import {
  COMPOSER_EMOJIS,
  formatChatAsTxt,
  formatChatTimestamp,
  formatDuration,
  formatScheduledDateTime,
  formatSessionCountdown,
  getWallpaperById,
  parseMcqFromText,
  QUICK_REACTIONS,
  SAMPLE_BIOLOGY_IMAGE_URL,
  STANDARD_STUDY_MODES,
} from "../utils/studyLogic";
import { FormattedStudyText } from "./FormattedStudyText";
import { GroupPollCard } from "./GroupPollCard";
import { MockExamCard } from "./MockExamCard";
import { QuizChallengeCard } from "./QuizChallengeCard";
import { TutorAvatar } from "./TutorAvatar";

interface ActiveChatScreenProps {
  mode: "tutor" | "group" | "partner";
  tutor?: TutorProfile;
  group?: StudyGroup;
  partner?: StudyPartner;
  messages: ChatMessage[];
  wallpaper: WallpaperId;
  isLoading: boolean;
  initialStagedImage: StagedImage | null;
  isPro: boolean;
  remainingFreePdfExports: number;
  autoOpenMockExam?: boolean;
  onClearAutoOpenMockExam?: () => void;
  onOpenProModal: (reason?: ProUpgradeReason) => void;
  onOpenAboutModal: () => void;
  onOpenBrainBreak: () => void;
  onBack: () => void;
  onSendMessage: (payload: {
    promptText: string;
    image: StagedImage | null;
    quotedMessage: QuotedMessageRef | null;
    studyMode?: StudyMode;
    audioDataUrl?: string;
    audioBase64?: string;
    audioMimeType?: string;
    audioDurationSec?: number;
  }) => Promise<boolean>;
  onCreatePoll: (poll: StudyPoll) => void;
  onVotePoll: (messageId: string, optionId: string) => void;
  onGenerateChallenge: (payload: {
    topic: string;
    image: StagedImage | null;
  }) => Promise<void>;
  onGenerateMockExam: (payload: {
    topic: string;
    subject: string;
    image: StagedImage | null;
  }) => Promise<void>;
  onSubmitMockExam: (
    messageId: string,
    selectedAnswers: Record<number, number>
  ) => void;
  onExportChatPdf: (chatTitle: string, messages: ChatMessage[]) => void;
  onExportSingleMockExamPdf: (exam: MockExam) => void;
  onConvertMessageToChallenge: (message: ChatMessage) => void;
  onSubmitChallenge: (
    messageId: string,
    selectedAnswers: Record<number, number>
  ) => void;
  onUpdateGroupSchedule: (scheduledAt: number) => void;
  onRetryMessage: (message: ChatMessage) => Promise<void>;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onToggleStar: (messageId: string) => void;
  onDeleteMessage: (messageId: string) => void;
  onClearChat: () => void;
  onOpenWallpaperModal: () => void;
  onOpenFlashcardsTab: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const WAVE_BAR_HEIGHTS = [
  32, 58, 84, 48, 92, 64, 40, 76, 88, 52, 68, 94, 46, 72, 60, 82, 38, 66, 50,
  78, 44, 62, 36, 54,
];

function toDateTimeInput(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const ActiveChatScreen: React.FC<ActiveChatScreenProps> = ({
  mode,
  tutor,
  group,
  partner,
  messages,
  wallpaper,
  isLoading,
  initialStagedImage,
  isPro,
  remainingFreePdfExports,
  autoOpenMockExam,
  onClearAutoOpenMockExam,
  onOpenProModal,
  onOpenAboutModal,
  onOpenBrainBreak,
  onBack,
  onSendMessage,
  onCreatePoll,
  onVotePoll,
  onGenerateChallenge,
  onGenerateMockExam,
  onSubmitMockExam,
  onExportChatPdf,
  onExportSingleMockExamPdf,
  onConvertMessageToChallenge,
  onSubmitChallenge,
  onUpdateGroupSchedule,
  onRetryMessage,
  onToggleReaction,
  onToggleStar,
  onDeleteMessage,
  onClearChat,
  onOpenWallpaperModal,
  onOpenFlashcardsTab,
}) => {
  const [inputText, setInputText] = useState("");
  const [studyMode, setStudyMode] = useState<StudyMode>(() =>
    tutor?.id === "quiz"
      ? "quiz"
      : tutor?.id === "flashcards"
        ? "flashcards"
        : "explain"
  );
  const [stagedImage, setStagedImage] = useState<StagedImage | null>(
    initialStagedImage
  );
  const [quotedMessage, setQuotedMessage] = useState<QuotedMessageRef | null>(
    null
  );
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [attachGridOpen, setAttachGridOpen] = useState(false);
  const [pasteNoteOpen, setPasteNoteOpen] = useState(false);
  const [pasteNoteDraft, setPasteNoteDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatQuery, setInChatQuery] = useState("");
  const [contextMessage, setContextMessage] = useState<ChatMessage | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  // Poll / Challenge / Mock Exam / Schedule modals
  const [actionChooserOpen, setActionChooserOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsDraft, setPollOptionsDraft] = useState(["", "", ""]);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [challengeTopic, setChallengeTopic] = useState("");
  const [mockExamModalOpen, setMockExamModalOpen] = useState(false);
  const [mockExamTopic, setMockExamTopic] = useState("");
  const [mockExamSubject, setMockExamSubject] = useState("");
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleDraft, setScheduleDraft] = useState(() =>
    toDateTimeInput(group?.scheduledAt ?? Date.now() + 45 * 60000)
  );

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<SpeechRecognitionLike | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartRef = useRef<number>(0);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const wallpaperObj = getWallpaperById(wallpaper);
  const isGroup = mode === "group" && Boolean(group);
  const isPartner = mode === "partner" && Boolean(partner);
  const chatTitle = isGroup
    ? group!.name
    : isPartner
      ? partner!.name
      : tutor?.name ?? "SnapStudy Tutor";
  const chatShortTitle = isGroup
    ? group!.name
    : isPartner
      ? partner!.name
      : tutor?.shortLabel ?? "SnapStudy Tutor";
  const hasStudentSent = messages.some((m) => m.sender === "student");

  useEffect(() => {
    setStudyMode(
      tutor?.id === "quiz"
        ? "quiz"
        : tutor?.id === "flashcards"
          ? "flashcards"
          : "explain"
    );
  }, [tutor?.id]);

  useEffect(() => {
    if (autoOpenMockExam) {
      if (isPro) {
        setMockExamModalOpen(true);
      } else {
        onOpenProModal("mock_exam");
      }
      onClearAutoOpenMockExam?.();
    }
  }, [autoOpenMockExam, isPro, onClearAutoOpenMockExam, onOpenProModal]);

  useEffect(() => {
    if (initialStagedImage) setStagedImage(initialStagedImage);
  }, [initialStagedImage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isLoading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [inputText]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
      if (audioPlayerRef.current) audioPlayerRef.current.pause();
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(
      () => setToastMsg((prev) => (prev === msg ? null : prev)),
      2400
    );
  };

  const matchingMessageIds = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return new Set<string>();
    return new Set(
      messages
        .filter(
          (m) =>
            m.text.toLowerCase().includes(q) ||
            (m.poll?.question.toLowerCase().includes(q) ?? false) ||
            (m.challenge?.title.toLowerCase().includes(q) ?? false)
        )
        .map((m) => m.id)
    );
  }, [messages, inChatQuery]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setAttachGridOpen(false);
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("Photo is over 10 MB. Please choose a smaller photo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      if (comma === -1) return;
      setStagedImage({
        dataUrl: result,
        base64: result.slice(comma + 1),
        mimeType: file.type || "image/jpeg",
        fileName: file.name || "study-notes.jpg",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleStageSamplePhoto = async () => {
    if (loadingSample) return;
    setLoadingSample(true);
    setAttachGridOpen(false);
    try {
      const res = await fetch(SAMPLE_BIOLOGY_IMAGE_URL);
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result ?? ""));
        r.onerror = () => reject(new Error("fail"));
        r.readAsDataURL(blob);
      });
      const comma = dataUrl.indexOf(",");
      if (comma !== -1) {
        setStagedImage({
          dataUrl,
          base64: dataUrl.slice(comma + 1),
          mimeType: blob.type || "image/jpeg",
          fileName: "biology-respiration-notes.jpg",
        });
      }
    } catch {
      showToast("Could not load sample notes photo.");
    } finally {
      setLoadingSample(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isLoading) return;
    const trimmed = inputText.trim();
    if (!trimmed && !stagedImage) return;

    const currentImg = stagedImage;
    const currentQuote = quotedMessage;
    setEmojiPickerOpen(false);
    setAttachGridOpen(false);

    const accepted = await onSendMessage({
      promptText: trimmed,
      image: currentImg,
      quotedMessage: currentQuote,
      studyMode,
    });
    if (accepted) {
      setInputText("");
      setStagedImage(null);
      setQuotedMessage(null);
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    }
  };

  const startVoiceRecording = async () => {
    if (isLoading || isRecording) return;
    setEmojiPickerOpen(false);
    setAttachGridOpen(false);
    setLiveTranscript("");
    setRecordingSeconds(0);
    audioChunksRef.current = [];

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechCtor) {
      try {
        const rec = new SpeechCtor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";
        rec.onresult = (evt) => {
          let text = "";
          for (let i = 0; i < evt.results.length; i++) {
            text += evt.results[i][0].transcript + " ";
          }
          setLiveTranscript(text.trim());
        };
        rec.onerror = () => {};
        rec.start();
        speechRecRef.current = rec;
      } catch {
        speechRecRef.current = null;
      }
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      } catch {
        if (!speechRecRef.current) {
          showToast("Microphone unavailable—type your question or paste notes.");
          return;
        }
      }
    } else if (!speechRecRef.current) {
      showToast("Voice recording is unavailable in this browser.");
      return;
    }

    recordingStartRef.current = Date.now();
    setIsRecording(true);
    recordingTimerRef.current = window.setInterval(() => {
      setRecordingSeconds(
        Math.max(1, Math.round((Date.now() - recordingStartRef.current) / 1000))
      );
    }, 500);
  };

  const cleanupRecording = () => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    if (mediaRecorderRef.current) {
      const rec = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      try {
        rec.stream.getTracks().forEach((t) => t.stop());
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    cleanupRecording();
    setLiveTranscript("");
    setRecordingSeconds(0);
  };

  const finishAndSendVoice = async () => {
    const durationSec = Math.max(
      1,
      Math.round((Date.now() - recordingStartRef.current) / 1000)
    );
    const spokenText = liveTranscript.trim();

    let audioDataUrl: string | undefined;
    let audioBase64: string | undefined;
    let audioMimeType: string | undefined;

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
        recorder.stop();
      });
      const blob = new Blob(audioChunksRef.current, {
        type: recorder.mimeType || "audio/webm",
      });
      if (blob.size > 0) {
        const dataUrl = await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result ?? ""));
          r.onerror = () => resolve("");
          r.readAsDataURL(blob);
        });
        const comma = dataUrl.indexOf(",");
        if (comma !== -1) {
          audioDataUrl = dataUrl;
          audioBase64 = dataUrl.slice(comma + 1);
          audioMimeType = blob.type || "audio/webm";
        }
      }
    }

    cleanupRecording();
    setLiveTranscript("");
    setRecordingSeconds(0);

    let finalTranscript = spokenText;
    if (!finalTranscript && audioBase64) {
      try {
        const trRes = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audioBase64, audioMimeType }),
        });
        if (trRes.ok) {
          const trData = (await trRes.json()) as { transcript?: string };
          if (trData.transcript) finalTranscript = trData.transcript.trim();
        }
      } catch {
        // fallback to audio in /api/study
      }
    }

    if (!finalTranscript && !audioBase64) {
      showToast("No speech detected—please try speaking again.");
      return;
    }

    const currentQuote = quotedMessage;
    const currentImg = stagedImage;
    setQuotedMessage(null);
    setStagedImage(null);

    await onSendMessage({
      promptText: finalTranscript,
      image: currentImg,
      quotedMessage: currentQuote,
      studyMode,
      audioDataUrl,
      audioBase64,
      audioMimeType,
      audioDurationSec: durationSec,
    });
  };

  const toggleAudioPlay = (msg: ChatMessage) => {
    if (!msg.audioDataUrl) return;
    if (playingAudioId === msg.id && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setPlayingAudioId(null);
      return;
    }
    if (audioPlayerRef.current) audioPlayerRef.current.pause();
    const audio = new Audio(msg.audioDataUrl);
    audioPlayerRef.current = audio;
    audio.onended = () => setPlayingAudioId(null);
    audio.onerror = () => setPlayingAudioId(null);
    setPlayingAudioId(msg.id);
    void audio.play().catch(() => setPlayingAudioId(null));
  };

  const handleExportTxt = () => {
    setMenuOpen(false);
    const content = formatChatAsTxt(chatTitle, messages);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `snapstudy-${isGroup ? group!.id : tutor?.id ?? "chat"}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Chat exported as TXT");
  };

  const handleOpenMockExam = () => {
    setMenuOpen(false);
    setActionChooserOpen(false);
    if (!isPro) {
      onOpenProModal("mock_exam");
      return;
    }
    setMockExamSubject(isGroup ? group!.subject : isPartner ? partner!.subject : "");
    setMockExamModalOpen(true);
  };

  const handleSubmitMockExamModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const topic = mockExamTopic.trim();
    if (!topic && !stagedImage) return;
    const subject = mockExamSubject.trim() || (isGroup ? group!.subject : "General Studies");
    const img = stagedImage;
    setMockExamModalOpen(false);
    setMockExamTopic("");
    setStagedImage(null);
    await onGenerateMockExam({ topic, subject, image: img });
  };

  const copyMessageText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast("Message copied");
  };

  const handleSubmitPollModal = (e: React.FormEvent) => {
    e.preventDefault();
    const q = pollQuestion.trim();
    const validOpts = pollOptionsDraft
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (!q || validOpts.length < 2) return;

    onCreatePoll({
      question: q,
      options: validOpts.map((label, idx) => ({
        id: `opt_${Date.now()}_${idx}`,
        label,
        votes: 0,
      })),
    });
    setPollQuestion("");
    setPollOptionsDraft(["", "", ""]);
    setPollModalOpen(false);
  };

  const handleSubmitChallengeModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const topic = challengeTopic.trim();
    if (!topic && !stagedImage) return;
    const img = stagedImage;
    setChallengeModalOpen(false);
    setChallengeTopic("");
    setStagedImage(null);
    await onGenerateChallenge({ topic, image: img });
  };

  const handleSubmitScheduleModal = (e: React.FormEvent) => {
    e.preventDefault();
    const ts = new Date(scheduleDraft).getTime();
    if (Number.isNaN(ts)) return;
    onUpdateGroupSchedule(ts);
    setScheduleModalOpen(false);
    showToast("Study session scheduled");
  };

  const startLongPress = (msg: ChatMessage) => {
    if (msg.isError || msg.sender === "system") return;
    longPressTimerRef.current = window.setTimeout(() => {
      setContextMessage(msg);
    }, 480);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const showSendButton = Boolean(inputText.trim() || stagedImage);
  const groupSubtitle = isGroup
    ? `${group!.participants.length} members · ${
        formatSessionCountdown(group!.scheduledAt).label
      } (${formatScheduledDateTime(group!.scheduledAt)})`
    : isPartner
      ? `1-on-1 Study Partner · ${partner!.subject}`
      : isLoading
        ? "typing..."
        : "online";

  return (
    <div className="flex flex-col flex-1 min-h-0 relative">
      {/* Top Chat Header (#008069) */}
      <header className="bg-[#008069] text-white shrink-0 shadow-sm z-30">
        <div className="flex items-center justify-between px-1.5 py-2 gap-1">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to chats"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 shrink-0 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {isGroup ? (
              <div className="w-9 h-9 rounded-full bg-[#005C4B] border border-white/25 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-white" />
              </div>
            ) : isPartner ? (
              <div
                style={{ backgroundColor: partner!.color }}
                className="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center font-display font-bold text-[13px] text-white shrink-0"
              >
                {partner!.initials}
              </div>
            ) : (
              <TutorAvatar
                avatarUrl={tutor!.avatarUrl}
                name={tutor!.name}
                initials={tutor!.initials}
                accentColor={tutor!.accentColor}
                sizeClass="w-9 h-9"
                showOnlineDot={true}
                ringBgClass="ring-[#008069]"
              />
            )}

            <div className="min-w-0 ml-1">
              <div className="flex items-center gap-1">
                <h1 className="font-display font-bold text-[15px] leading-tight truncate">
                  {chatTitle}
                </h1>
                {!isGroup && !isPartner && tutor?.verified && (
                  <BadgeCheck
                    className="w-4 h-4 text-[#25D366] fill-[#25D366] stroke-[#008069] shrink-0"
                    aria-label="Verified"
                  />
                )}
              </div>
              <p className="text-[11px] text-white/85 leading-tight truncate">
                {isLoading && (isGroup || isPartner) ? "@SnapStudy typing..." : groupSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center shrink-0 gap-0.5">
            <button
              type="button"
              onClick={() => onOpenProModal("manual")}
              aria-label={
                isPro
                  ? "SnapStudy Pro active"
                  : remainingFreePdfExports > 0
                    ? "Free plan with 1 free sample PDF. Upgrade to Pro"
                    : "Free plan. Upgrade to Pro"
              }
              data-testid="chat-plan-pill"
              className={`px-2 py-1 rounded-full text-[10.5px] font-bold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                isPro
                  ? "bg-[#FEF08A] text-[#111B21] hover:bg-[#FDE047]"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              {isPro
                ? "PRO 👑"
                : remainingFreePdfExports > 0
                  ? "1 Free PDF"
                  : "Free Plan"}
            </button>

            <button
              type="button"
              onClick={() => {
                setInChatSearchOpen((o) => !o);
                if (inChatSearchOpen) setInChatQuery("");
              }}
              aria-label="Search in chat"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 transition-colors"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setActionChooserOpen(true)}
              aria-label="Create Poll, Challenge or Mock Exam"
              title="Study Tools"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 transition-colors"
            >
              <Trophy className="w-[18px] h-[18px]" />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Chat options menu"
                aria-expanded={menuOpen}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 transition-colors"
              >
                <MoreVertical className="w-[18px] h-[18px]" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-1 top-11 w-68 bg-white text-[#111B21] rounded-xl shadow-lg border border-black/10 py-1.5 z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenBrainBreak();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-semibold text-[#008069] hover:bg-[#E7F8F0]"
                  >
                    Brain Break 🎮
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleOpenMockExam}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-semibold hover:bg-[#F5F6F6] flex items-center justify-between gap-2"
                  >
                    <span>20-Question Mock Exam</span>
                    {!isPro && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FEF08A] text-[#111B21]">
                        PRO 👑
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onExportChatPdf(chatTitle, messages);
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6] flex items-center justify-between gap-2"
                  >
                    <span>Download Study Guide (PDF)</span>
                    {!isPro && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          remainingFreePdfExports > 0
                            ? "bg-[#E7F8F0] text-[#008069]"
                            : "bg-[#FEF08A] text-[#111B21]"
                        }`}
                      >
                        {remainingFreePdfExports > 0 ? "1 Free" : "PRO 👑"}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportTxt}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                  >
                    Export Chat as TXT (Free)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setPollModalOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                  >
                    Create Study Poll
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setChallengeModalOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                  >
                    Create 5-Q Quiz Challenge
                  </button>
                  {isGroup && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setScheduleModalOpen(true);
                      }}
                      className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                    >
                      Schedule Class Time
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenWallpaperModal();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                  >
                    Change Wallpaper
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAboutModal();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                  >
                    About SnapStudy
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onClearChat();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-[#DC2626] hover:bg-[#FFF5F5]"
                  >
                    Clear Chat
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* In-Chat Search Bar */}
        {inChatSearchOpen && (
          <div className="px-3 pb-2.5 flex items-center gap-2">
            <div className="flex-1 bg-white rounded-full px-3.5 py-1.5 flex items-center gap-2 text-[#111B21]">
              <Search className="w-4 h-4 text-[#54656F] shrink-0" />
              <input
                type="search"
                autoFocus
                value={inChatQuery}
                onChange={(e) => setInChatQuery(e.target.value)}
                placeholder="Search messages in this chat..."
                aria-label="Search messages in chat"
                className="w-full text-[13.5px] bg-transparent focus:outline-none"
              />
              {inChatQuery && (
                <span className="text-[11px] font-semibold text-[#008069] tabular-nums shrink-0">
                  {matchingMessageIds.size} match
                  {matchingMessageIds.size === 1 ? "" : "es"}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setInChatSearchOpen(false);
                setInChatQuery("");
              }}
              aria-label="Close in-chat search"
              className="text-[12.5px] font-semibold text-white/95 px-2 py-1"
            >
              Done
            </button>
          </div>
        )}
      </header>

      {/* Sticky Study Mode Selector + Pro 20-Q Mock Exam Strip */}
      <div
        data-testid="study-mode-strip"
        className="bg-white border-b border-black/8 px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 shrink-0 z-20"
      >
        {STANDARD_STUDY_MODES.map((m) => {
          const active = studyMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => setStudyMode(m.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                active
                  ? "bg-[#008069] text-white border-[#008069]"
                  : "bg-[#F0F2F5] text-[#111B21] border-transparent hover:bg-[#E4E6EB]"
              }`}
            >
              {m.shortLabel}
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleOpenMockExam}
          data-testid="mock-exam-strip-btn"
          className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-[#008069]/25 bg-[#FEF08A]/75 hover:bg-[#FEF08A] text-[#111B21] inline-flex items-center gap-1"
        >
          <GraduationCap className="w-3.5 h-3.5 text-[#008069]" />
          <span>20-Q Mock Exam</span>
          {!isPro && <Crown className="w-3 h-3 text-[#B45309]" />}
        </button>

        <button
          type="button"
          onClick={() => onExportChatPdf(chatTitle, messages)}
          data-testid="chat-pdf-strip-btn"
          className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-black/10 bg-white hover:bg-[#F0F2F5] text-[#008069] inline-flex items-center gap-1"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>{isPro ? "PDF" : remainingFreePdfExports > 0 ? "PDF (1 Free)" : "PDF 👑"}</span>
        </button>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="absolute top-26 left-1/2 -translate-x-1/2 z-40 bg-[#111B21]/90 text-white text-[12.5px] font-medium px-3.5 py-1.5 rounded-full shadow-md pointer-events-none whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Chat Canvas */}
      <div
        className={`flex-1 overflow-y-auto study-scroll ${wallpaperObj.className} px-3.5 py-3 space-y-2.5`}
        data-testid="active-chat-canvas"
      >
        <div className="flex justify-center">
          <p className="bg-[#FFEECD] text-[#54656F] text-[11.5px] font-medium text-center px-3.5 py-1.5 rounded-lg shadow-[0_1px_0.5px_rgba(11,20,26,0.08)] max-w-[340px]">
            🔒 Study notes are saved locally on your device
          </p>
        </div>

        <div className="flex justify-center pb-0.5">
          <span className="bg-white/90 text-[#54656F] text-[11px] font-semibold px-3 py-1 rounded-lg shadow-[0_1px_0.5px_rgba(11,20,26,0.1)] tracking-wide">
            TODAY
          </span>
        </div>

        {/* Messages */}
        {messages.map((msg) => {
          if (msg.sender === "system") {
            return (
              <div key={msg.id} className="flex justify-center">
                <p className="bg-white/90 text-[#54656F] text-[12px] text-center px-3.5 py-1.5 rounded-xl shadow-2xs max-w-[340px]">
                  {msg.text}
                </p>
              </div>
            );
          }

          const isStudent = msg.sender === "student";
          const isMatch = matchingMessageIds.has(msg.id);
          const hasReactions = msg.reactions && msg.reactions.length > 0;
          const convertibleQuiz =
            !isStudent &&
            !msg.challenge &&
            !msg.poll &&
            !msg.isError &&
            parseMcqFromText(msg.text, `${chatShortTitle} Challenge`) !== null;

          return (
            <div
              key={msg.id}
              className={`flex ${isStudent ? "justify-end" : "justify-start"} ${
                hasReactions ? "pb-3" : ""
              }`}
            >
              <div
                onTouchStart={() => startLongPress(msg)}
                onTouchEnd={cancelLongPress}
                onTouchMove={cancelLongPress}
                className={`group relative max-w-[88%] rounded-xl px-3 pt-2 pb-1.5 shadow-[0_1px_1px_rgba(11,20,26,0.13)] ${
                  msg.isError
                    ? "bg-[#FFF5F5] border border-[#FECACA] rounded-tl-xs"
                    : isStudent
                      ? "bg-[#D9FDD3] wa-bubble-out"
                      : "bg-white wa-bubble-in"
                } ${isMatch ? "ring-2 ring-[#1877F2]" : ""}`}
              >
                {/* Downward Chevron Context Menu Trigger */}
                {!msg.isError && (
                  <button
                    type="button"
                    onClick={() => setContextMessage(msg)}
                    aria-label={`Message options for ${
                      isStudent ? "your message" : msg.senderLabel || chatShortTitle
                    }`}
                    className={`absolute top-1 right-1 w-6 h-6 rounded-full flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity ${
                      isStudent
                        ? "bg-[#D9FDD3]/90 hover:bg-[#C3F3BD] text-[#54656F]"
                        : "bg-white/90 hover:bg-[#F0F2F5] text-[#54656F]"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                )}

                {/* Group Sender Name Header */}
                {isGroup && !isStudent && msg.senderLabel && (
                  <p className="text-[12px] font-bold text-[#008069] mb-1 pr-5">
                    {msg.senderLabel}
                  </p>
                )}

                {/* Quoted Reply Block */}
                {msg.quotedMessage && (
                  <div
                    className={`mb-1.5 pl-2.5 pr-5 py-1.5 rounded-lg border-l-4 border-[#008069] text-[12.5px] ${
                      isStudent ? "bg-[#C9F2C2]" : "bg-[#F0F2F5]"
                    }`}
                  >
                    <p className="font-semibold text-[#008069] truncate">
                      {msg.quotedMessage.senderName}
                    </p>
                    <p className="text-[#54656F] line-clamp-2">
                      {msg.quotedMessage.snippet}
                    </p>
                  </div>
                )}

                {/* Attached Photo */}
                {msg.imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLightboxImage(msg.imageDataUrl ?? null)}
                    aria-label="View attached note photo"
                    className="block w-full mb-1.5 pr-4 rounded-lg overflow-hidden border border-black/8"
                  >
                    <img
                      src={msg.imageDataUrl}
                      alt="Uploaded study notes"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-56 object-cover"
                    />
                  </button>
                )}

                {/* Audio Waveform Bubble */}
                {msg.audioDataUrl && (
                  <div className="flex items-center gap-2.5 py-1 pr-5 min-w-[210px]">
                    <button
                      type="button"
                      onClick={() => toggleAudioPlay(msg)}
                      aria-label={
                        playingAudioId === msg.id
                          ? "Pause voice note"
                          : "Play voice note"
                      }
                      className="w-9 h-9 rounded-full bg-[#008069] text-white flex items-center justify-center shrink-0"
                    >
                      {playingAudioId === msg.id ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 translate-x-[1px]" />
                      )}
                    </button>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-[2px] h-6">
                        {WAVE_BAR_HEIGHTS.map((h, idx) => (
                          <span
                            key={idx}
                            style={{ height: `${Math.round((h / 100) * 20)}px` }}
                            className={`w-[3px] rounded-full ${
                              playingAudioId === msg.id
                                ? "bg-[#008069]"
                                : "bg-[#8696A0]"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="block text-[10.5px] text-[#54656F] tabular-nums">
                        {formatDuration(msg.audioDurationSec ?? 1)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Interactive Study Poll */}
                {msg.poll && (
                  <GroupPollCard
                    poll={msg.poll}
                    onVote={(optionId) => onVotePoll(msg.id, optionId)}
                  />
                )}

                {/* Interactive Quiz Challenge Card */}
                {msg.challenge && (
                  <QuizChallengeCard
                    challenge={msg.challenge}
                    onSubmitAnswers={(selected) =>
                      onSubmitChallenge(msg.id, selected)
                    }
                  />
                )}

                {/* 20-Question Mock Exam & Official Marking Scheme Card */}
                {msg.mockExam && (
                  <MockExamCard
                    exam={msg.mockExam}
                    onSubmitAnswers={(selected) =>
                      onSubmitMockExam(msg.id, selected)
                    }
                    onDownloadExamPdf={onExportSingleMockExamPdf}
                  />
                )}

                {/* Text Content */}
                {msg.isError ? (
                  <div className="space-y-2 pr-2">
                    <p className="text-[13.5px] text-[#991B1B]">{msg.text}</p>
                    {msg.retryPayload && (
                      <button
                        type="button"
                        onClick={() => void onRetryMessage(msg)}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#008069] text-white text-[12px] font-semibold"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Retry
                      </button>
                    )}
                  </div>
                ) : (
                  msg.text && (
                    <div className="pr-5">
                      {isStudent ? (
                        <p className="text-[14.5px] leading-[1.45] text-[#111B21] whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      ) : (
                        <FormattedStudyText text={msg.text} />
                      )}
                    </div>
                  )
                )}

                {/* Turn Quiz into Interactive Challenge Button */}
                {convertibleQuiz && (
                  <button
                    type="button"
                    onClick={() => onConvertMessageToChallenge(msg)}
                    className="mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#E7F3FF] hover:bg-[#D4E9FF] text-[#1877F2] text-[12px] font-bold transition-colors"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    Challenge Friends (Interactive Quiz)
                  </button>
                )}

                {/* Flashcard Auto-Added Shortcut */}
                {typeof msg.parsedFlashcardCount === "number" &&
                  msg.parsedFlashcardCount > 0 && (
                    <button
                      type="button"
                      onClick={onOpenFlashcardsTab}
                      className="mt-2 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#E7F8F0] hover:bg-[#D5F2E4] text-[#008069] text-[12px] font-semibold transition-colors"
                    >
                      <span>
                        ✓ {msg.parsedFlashcardCount} flashcards added to deck
                      </span>
                      <span className="underline">Open Deck</span>
                    </button>
                  )}

                {/* Timestamp, Star, & Blue Checkmarks */}
                <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-[#667781]">
                  {msg.starred && (
                    <Star
                      className="w-3 h-3 fill-[#8696A0] text-[#8696A0]"
                      aria-label="Starred"
                    />
                  )}
                  <span className="tabular-nums">
                    {formatChatTimestamp(msg.timestamp)}
                  </span>
                  {isStudent && (
                    <CheckCheck
                      className="w-3.5 h-3.5 text-[#53BDEB] shrink-0"
                      aria-label="Read"
                    />
                  )}
                </div>

                {/* Attached Emoji Reactions */}
                {hasReactions && (
                  <div
                    className={`absolute -bottom-3 ${
                      isStudent ? "right-2" : "left-2"
                    } flex items-center gap-0.5 bg-white border border-black/10 rounded-full px-1.5 py-0.5 shadow-xs z-10`}
                  >
                    {msg.reactions.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onToggleReaction(msg.id, emoji)}
                        aria-label={`Remove ${emoji} reaction`}
                        className="text-[13px] leading-none hover:scale-110 transition-transform px-0.5"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Quick Starter Card */}
        {!hasStudentSent && !isLoading && (
          <div className="bg-white/95 rounded-xl p-3 shadow-[0_1px_1px_rgba(11,20,26,0.1)] border border-black/5 space-y-2">
            <p className="text-[12px] font-semibold text-[#54656F] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#008069]" />
              {isGroup
                ? "Group study quick actions"
                : `Try with ${chatShortTitle}`}
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void handleStageSamplePhoto()}
                disabled={loadingSample}
                className="min-h-[34px] px-3 py-1.5 rounded-full bg-[#E7F8F0] hover:bg-[#D5F2E4] text-[#008069] text-[12.5px] font-semibold transition-colors"
              >
                {loadingSample ? "Loading..." : "📷 Try sample biology notes"}
              </button>
              {isGroup ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setInputText("@SnapStudy explain cellular respiration simply");
                      textareaRef.current?.focus();
                    }}
                    className="min-h-[34px] px-3 py-1.5 rounded-full bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#111B21] text-[12.5px] font-medium"
                  >
                    Ask @SnapStudy
                  </button>
                  <button
                    type="button"
                    onClick={() => setChallengeModalOpen(true)}
                    className="min-h-[34px] px-3 py-1.5 rounded-full bg-[#E7F3FF] hover:bg-[#D4E9FF] text-[#1877F2] text-[12.5px] font-semibold"
                  >
                    🏆 Launch Quiz Challenge
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setInputText(
                      tutor?.id === "quiz"
                        ? "Quiz me on Cellular Respiration and ATP"
                        : tutor?.id === "flashcards"
                          ? "Newton's three laws of motion"
                          : tutor?.id === "eli5"
                            ? "Explain DNA replication like I'm five"
                            : "Explain how photosynthesis turns sunlight into glucose"
                    );
                    textareaRef.current?.focus();
                  }}
                  className="min-h-[34px] px-3 py-1.5 rounded-full bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#111B21] text-[12.5px] font-medium"
                >
                  Try sample question
                </button>
              )}
            </div>
          </div>
        )}

        {/* Animated Three-Dot "typing..." Bubble */}
        {isLoading && (
          <div className="flex justify-start" aria-live="polite" aria-label="Tutor is typing">
            <div className="bg-white wa-bubble-in rounded-xl px-4 py-3 shadow-[0_1px_1px_rgba(11,20,26,0.13)] flex items-center gap-2">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#667781] typing-dot-1" />
                <span className="w-2 h-2 rounded-full bg-[#667781] typing-dot-2" />
                <span className="w-2 h-2 rounded-full bg-[#667781] typing-dot-3" />
              </div>
              <span className="text-[12.5px] text-[#667781] font-medium">
                {isGroup ? "@SnapStudy typing..." : "typing..."}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Composer Bar (#F0F2F5) */}
      <div className="bg-[#F0F2F5] border-t border-black/8 shrink-0 relative z-20">
        {emojiPickerOpen && (
          <div
            role="region"
            aria-label="Emoji picker"
            className="px-3 py-2.5 bg-white border-b border-black/8 flex flex-wrap gap-2"
          >
            {COMPOSER_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setInputText((prev) => `${prev}${emoji}`);
                  textareaRef.current?.focus();
                }}
                className="w-9 h-9 rounded-lg hover:bg-[#F0F2F5] text-[20px] flex items-center justify-center"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Paperclip Attachment Grid Popup */}
        {attachGridOpen && (
          <div
            role="region"
            aria-label="Attachment options"
            className="px-3 py-3.5 bg-white border-b border-black/8 grid grid-cols-4 gap-2"
          >
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl hover:bg-[#F5F6F6]"
            >
              <span className="w-11 h-11 rounded-full bg-[#EC407A] text-white flex items-center justify-center shadow-xs">
                <Camera className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-medium text-[#111B21]">
                Camera
              </span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl hover:bg-[#F5F6F6]"
            >
              <span className="w-11 h-11 rounded-full bg-[#7E57C2] text-white flex items-center justify-center shadow-xs">
                <ImageIcon className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-medium text-[#111B21]">
                Gallery
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttachGridOpen(false);
                setPollModalOpen(true);
              }}
              className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl hover:bg-[#F5F6F6]"
            >
              <span className="w-11 h-11 rounded-full bg-[#008069] text-white flex items-center justify-center shadow-xs">
                <BarChart3 className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-medium text-[#111B21]">
                Create Poll
              </span>
            </button>

            {isGroup ? (
              <button
                type="button"
                onClick={() => {
                  setAttachGridOpen(false);
                  setScheduleModalOpen(true);
                }}
                className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl hover:bg-[#F5F6F6]"
              >
                <span className="w-11 h-11 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs">
                  <CalendarClock className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-medium text-[#111B21] text-center leading-tight">
                  Schedule Class
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAttachGridOpen(false);
                  setPasteNoteOpen(true);
                }}
                className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl hover:bg-[#F5F6F6]"
              >
                <span className="w-11 h-11 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs">
                  <ClipboardPaste className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-medium text-[#111B21] text-center leading-tight">
                  Paste Note
                </span>
              </button>
            )}
          </div>
        )}

        {/* Quoted Reply Bar */}
        {quotedMessage && (
          <div
            data-testid="quoted-reply-bar"
            className="px-3 pt-2 flex items-center justify-between gap-2"
          >
            <div className="flex-1 bg-white rounded-xl pl-3 pr-2 py-2 border-l-4 border-[#008069] shadow-2xs flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <p className="text-[12px] font-bold text-[#008069] truncate">
                  {quotedMessage.senderName}
                </p>
                <p className="text-[12.5px] text-[#54656F] truncate">
                  {quotedMessage.snippet}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuotedMessage(null)}
                aria-label="Cancel reply"
                className="w-7 h-7 rounded-full hover:bg-[#F0F2F5] flex items-center justify-center text-[#54656F] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Staged Image Preview Bar */}
        {stagedImage && (
          <div
            data-testid="staged-image-bar"
            className="px-3 pt-2 flex items-center justify-between gap-2"
          >
            <div className="flex-1 bg-white rounded-xl p-1.5 pr-2.5 border border-black/8 shadow-2xs flex items-center gap-2.5 min-w-0">
              <img
                src={stagedImage.dataUrl}
                alt="Staged note photo"
                className="w-11 h-11 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-[#111B21] truncate">
                  {stagedImage.fileName}
                </p>
                <p className="text-[11px] text-[#008069] font-medium">
                  Ready for {isGroup ? "@SnapStudy" : chatShortTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStagedImage(null)}
                aria-label="Remove staged photo"
                className="w-7 h-7 rounded-full bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#54656F] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />

        {isRecording ? (
          <div className="px-2.5 py-2 flex items-center gap-2">
            <button
              type="button"
              onClick={cancelVoiceRecording}
              aria-label="Cancel voice recording"
              className="w-11 h-11 rounded-full bg-white text-[#DC2626] hover:bg-[#FFF5F5] flex items-center justify-center shrink-0 shadow-2xs"
            >
              <Trash2 className="w-5 h-5" />
            </button>

            <div className="flex-1 bg-white rounded-full px-4 py-2.5 flex items-center gap-2 shadow-2xs min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-pulse shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#111B21] tabular-nums shrink-0">
                {formatDuration(recordingSeconds)}
              </span>
              <span className="text-[12.5px] text-[#667781] truncate">
                {liveTranscript || "Listening to your question..."}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void finishAndSendVoice()}
              aria-label="Send voice note"
              className="w-11 h-11 rounded-full bg-[#00A884] hover:bg-[#008F72] text-white flex items-center justify-center shrink-0 shadow-xs"
            >
              <Send className="w-[18px] h-[18px] translate-x-[1px]" />
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSend(e)}
            className="px-2 py-2 flex items-end gap-1.5"
          >
            <div className="flex-1 bg-white rounded-3xl border border-black/8 px-1.5 py-1 flex items-end gap-0.5 shadow-2xs min-h-[46px]">
              <button
                type="button"
                onClick={() => {
                  setEmojiPickerOpen((o) => !o);
                  setAttachGridOpen(false);
                }}
                aria-label="Toggle emoji picker"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  emojiPickerOpen
                    ? "text-[#008069] bg-[#E7F8F0]"
                    : "text-[#54656F] hover:bg-black/5"
                }`}
              >
                <Smile className="w-[21px] h-[21px]" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={
                  isGroup
                    ? "Message group or @SnapStudy..."
                    : tutor?.placeholder ?? "Message"
                }
                aria-label="Message input"
                className="flex-1 resize-none bg-transparent py-2 px-1 text-[14.5px] leading-[1.35] text-[#111B21] placeholder:text-[#667781] focus:outline-none max-h-[120px]"
              />

              <button
                type="button"
                onClick={() => {
                  setAttachGridOpen((o) => !o);
                  setEmojiPickerOpen(false);
                }}
                aria-label="Attach study material"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  attachGridOpen
                    ? "text-[#008069] bg-[#E7F8F0]"
                    : "text-[#54656F] hover:bg-black/5"
                }`}
              >
                <Paperclip className="w-[20px] h-[20px] -rotate-45" />
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                aria-label="Open camera"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656F] hover:bg-black/5 shrink-0 transition-colors"
              >
                <Camera className="w-[20px] h-[20px]" />
              </button>
            </div>

            {showSendButton ? (
              <button
                type="submit"
                disabled={isLoading}
                aria-label="Send message"
                className="w-11 h-11 rounded-full bg-[#00A884] hover:bg-[#008F72] disabled:opacity-50 text-white flex items-center justify-center shrink-0 shadow-xs transition-all"
              >
                <Send className="w-[18px] h-[18px] translate-x-[1px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startVoiceRecording()}
                disabled={isLoading}
                aria-label="Record voice question"
                className="w-11 h-11 rounded-full bg-[#00A884] hover:bg-[#008F72] disabled:opacity-50 text-white flex items-center justify-center shrink-0 shadow-xs transition-all"
              >
                <Mic className="w-[20px] h-[20px]" />
              </button>
            )}
          </form>
        )}
      </div>

      {/* Header Action Chooser (Poll vs Challenge) */}
      {actionChooserOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Poll or Challenge"
          onClick={() => setActionChooserOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[340px] bg-white rounded-2xl shadow-xl overflow-hidden divide-y divide-black/8"
          >
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-[15px]">
                Group Study Tools
              </h2>
              <button
                type="button"
                onClick={() => setActionChooserOpen(false)}
                aria-label="Close"
                className="p-1 rounded-full hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setActionChooserOpen(false);
                setPollModalOpen(true);
              }}
              className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-[#F5F6F6] text-left"
            >
              <span className="w-10 h-10 rounded-full bg-[#E7F8F0] text-[#008069] flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </span>
              <div>
                <p className="font-display font-bold text-[14px] text-[#111B21]">
                  Create Study Poll
                </p>
                <p className="text-[12px] text-[#667781]">
                  Vote on revision topics or session plans
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActionChooserOpen(false);
                setChallengeModalOpen(true);
              }}
              className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-[#F5F6F6] text-left"
            >
              <span className="w-10 h-10 rounded-full bg-[#E7F3FF] text-[#1877F2] flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </span>
              <div>
                <p className="font-display font-bold text-[14px] text-[#111B21]">
                  Launch 5-Q Quiz Challenge
                </p>
                <p className="text-[12px] text-[#667781]">
                  Free 5-question interactive quiz &amp; leaderboard
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleOpenMockExam}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F5F6F6] text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-full bg-[#FEF9C3] text-[#B45309] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-display font-bold text-[14px] text-[#111B21]">
                    20-Question Mock Exam
                  </p>
                  <p className="text-[12px] text-[#667781]">
                    Full exam + official marking scheme
                  </p>
                </div>
              </div>
              {!isPro && (
                <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEF08A] text-[#111B21]">
                  PRO 👑
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Generate 20-Question Mock Exam Modal */}
      {mockExamModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Generate 20-Question Mock Exam"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[400px] bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#FEF08A]" />
                <h2 className="font-display font-bold text-[15.5px]">
                  20-Question Mock Exam
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMockExamModalOpen(false)}
                aria-label="Close mock exam dialog"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => void handleSubmitMockExamModal(e)}
              className="p-4 space-y-3"
            >
              <p className="text-[13px] text-[#54656F]">
                Generate a complete 20-question exam with an official 20-mark marking scheme and offline PDF export.
              </p>
              <div>
                <label
                  htmlFor="mock-exam-subject"
                  className="block text-[12px] font-semibold text-[#54656F] mb-1"
                >
                  Subject
                </label>
                <input
                  id="mock-exam-subject"
                  type="text"
                  value={mockExamSubject}
                  onChange={(e) => setMockExamSubject(e.target.value)}
                  placeholder="e.g. Biology, Chemistry, Calculus"
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-[14px] focus:outline-none focus:border-[#008069]"
                />
              </div>
              <div>
                <label
                  htmlFor="mock-exam-topic"
                  className="block text-[12px] font-semibold text-[#54656F] mb-1"
                >
                  Exam Topic / Syllabus Focus
                </label>
                <input
                  id="mock-exam-topic"
                  type="text"
                  value={mockExamTopic}
                  onChange={(e) => setMockExamTopic(e.target.value)}
                  placeholder="e.g. Cellular Respiration, Photosynthesis & Enzymes"
                  aria-label="Mock exam topic"
                  className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-[14px] focus:outline-none focus:border-[#008069]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMockExamModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-[13px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!mockExamTopic.trim() && !stagedImage}
                  className="px-4 py-2 rounded-lg bg-[#008069] hover:bg-[#006D5B] disabled:bg-[#9CA3AF] text-white text-[13px] font-bold"
                >
                  Generate 20-Q Exam
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Poll Modal */}
      {pollModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Study Poll"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[400px] bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-[15.5px]">
                Create Poll
              </h2>
              <button
                type="button"
                onClick={() => setPollModalOpen(false)}
                aria-label="Close poll dialog"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitPollModal} className="p-4 space-y-3">
              <div>
                <label
                  htmlFor="poll-question-input"
                  className="block text-[12px] font-semibold text-[#54656F] mb-1"
                >
                  Question
                </label>
                <input
                  id="poll-question-input"
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="What topic are we revising tonight?"
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-[14px] focus:outline-none focus:border-[#008069]"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-[12px] font-semibold text-[#54656F]">
                  Options (min 2)
                </span>
                {pollOptionsDraft.map((optVal, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={optVal}
                    onChange={(e) =>
                      setPollOptionsDraft((prev) =>
                        prev.map((v, i) => (i === idx ? e.target.value : v))
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                    aria-label={`Poll option ${idx + 1}`}
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-[13.5px] focus:outline-none focus:border-[#008069]"
                  />
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPollModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-[13px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    !pollQuestion.trim() ||
                    pollOptionsDraft.filter((s) => s.trim().length > 0).length < 2
                  }
                  className="px-4 py-2 rounded-lg bg-[#008069] hover:bg-[#006D5B] disabled:bg-[#9CA3AF] text-white text-[13px] font-semibold"
                >
                  Post Poll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Launch Quiz Challenge Modal */}
      {challengeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Quiz Challenge"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[400px] bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-[15.5px]">
                Launch Quiz Challenge
              </h2>
              <button
                type="button"
                onClick={() => setChallengeModalOpen(false)}
                aria-label="Close quiz challenge dialog"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => void handleSubmitChallengeModal(e)}
              className="p-4 space-y-3"
            >
              <p className="text-[13px] text-[#54656F]">
                Enter a topic (or use your staged note photo) to generate a live 5-question Challenge Card with a Group Leaderboard.
              </p>
              <input
                type="text"
                value={challengeTopic}
                onChange={(e) => setChallengeTopic(e.target.value)}
                placeholder={
                  isGroup
                    ? `e.g. ${group!.subject}: Cellular Respiration`
                    : "e.g. Cellular Respiration & ATP"
                }
                aria-label="Quiz challenge topic"
                className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-[14px] focus:outline-none focus:border-[#008069]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setChallengeModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-[13px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!challengeTopic.trim() && !stagedImage}
                  className="px-4 py-2 rounded-lg bg-[#008069] hover:bg-[#006D5B] disabled:bg-[#9CA3AF] text-white text-[13px] font-semibold"
                >
                  Generate Challenge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Class Modal */}
      {scheduleModalOpen && isGroup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Schedule study session"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[380px] bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-[15.5px]">
                Schedule Class Session
              </h2>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                aria-label="Close schedule dialog"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitScheduleModal} className="p-4 space-y-3">
              <input
                type="datetime-local"
                value={scheduleDraft}
                onChange={(e) => setScheduleDraft(e.target.value)}
                aria-label="Session date and time"
                className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-[14px] focus:outline-none focus:border-[#008069]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-[13px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#008069] hover:bg-[#006D5B] text-white text-[13px] font-semibold"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Context Menu */}
      {contextMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Message actions"
          onClick={() => setContextMessage(null)}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[320px] space-y-2.5"
          >
            <div className="bg-white rounded-full px-3 py-2 shadow-xl flex items-center justify-between gap-1 border border-black/10">
              {QUICK_REACTIONS.map((emoji) => {
                const active = contextMessage.reactions.includes(emoji);
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onToggleReaction(contextMessage.id, emoji);
                      setContextMessage(null);
                    }}
                    aria-label={`React with ${emoji}`}
                    aria-pressed={active}
                    className={`w-10 h-10 rounded-full text-[22px] flex items-center justify-center transition-transform hover:scale-115 ${
                      active
                        ? "bg-[#E7F8F0] ring-2 ring-[#008069]"
                        : "hover:bg-[#F0F2F5]"
                    }`}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-black/10 overflow-hidden divide-y divide-black/6">
              <button
                type="button"
                onClick={() => {
                  const snippetSource =
                    contextMessage.text ||
                    (contextMessage.poll
                      ? `Poll: ${contextMessage.poll.question}`
                      : contextMessage.challenge
                        ? `Quiz: ${contextMessage.challenge.title}`
                        : contextMessage.imageDataUrl
                          ? "Photo of study notes"
                          : "Voice note");
                  setQuotedMessage({
                    id: contextMessage.id,
                    senderName:
                      contextMessage.sender === "student"
                        ? "You"
                        : contextMessage.senderLabel || chatShortTitle,
                    snippet:
                      snippetSource.length > 90
                        ? `${snippetSource.slice(0, 88)}…`
                        : snippetSource,
                  });
                  setContextMessage(null);
                  textareaRef.current?.focus();
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-[14.5px] font-medium text-[#111B21] hover:bg-[#F5F6F6]"
              >
                <Reply className="w-4 h-4 text-[#008069]" />
                Reply
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleStar(contextMessage.id);
                  showToast(
                    contextMessage.starred
                      ? "Removed from Saved Guides"
                      : "Saved to Saved Guides tab"
                  );
                  setContextMessage(null);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-[14.5px] font-medium text-[#111B21] hover:bg-[#F5F6F6]"
              >
                <Star
                  className={`w-4 h-4 ${
                    contextMessage.starred
                      ? "fill-[#EAB308] text-[#EAB308]"
                      : "text-[#54656F]"
                  }`}
                />
                {contextMessage.starred ? "Remove from Saved" : "Save / Star Guide"}
              </button>

              <button
                type="button"
                onClick={() => {
                  void copyMessageText(
                    contextMessage.text ||
                      contextMessage.poll?.question ||
                      contextMessage.challenge?.title ||
                      ""
                  );
                  setContextMessage(null);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-[14.5px] font-medium text-[#111B21] hover:bg-[#F5F6F6]"
              >
                <Copy className="w-4 h-4 text-[#54656F]" />
                Copy Text
              </button>

              <button
                type="button"
                onClick={() => {
                  onDeleteMessage(contextMessage.id);
                  setContextMessage(null);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 text-[14.5px] font-medium text-[#DC2626] hover:bg-[#FFF5F5]"
              >
                <Trash2 className="w-4 h-4" />
                Delete Message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paste Note Modal */}
      {pasteNoteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Paste text note"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[420px] bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-[15.5px]">
                Paste Study Notes
              </h2>
              <button
                type="button"
                onClick={() => setPasteNoteOpen(false)}
                aria-label="Close paste note dialog"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <textarea
                rows={6}
                value={pasteNoteDraft}
                onChange={(e) => setPasteNoteDraft(e.target.value)}
                placeholder="Paste lecture notes or textbook excerpts..."
                className="w-full rounded-xl border border-black/15 p-3 text-[14px] focus:outline-none focus:border-[#008069]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasteNoteOpen(false)}
                  className="px-4 py-2 rounded-lg text-[13.5px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pasteNoteDraft.trim()) {
                      setInputText((prev) =>
                        prev ? `${prev}\n\n${pasteNoteDraft.trim()}` : pasteNoteDraft.trim()
                      );
                    }
                    setPasteNoteDraft("");
                    setPasteNoteOpen(false);
                    textareaRef.current?.focus();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#008069] hover:bg-[#006D5B] text-white text-[13.5px] font-semibold"
                >
                  Insert into Message
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Study note photo preview"
          className="fixed inset-0 z-50 bg-black/88 flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close photo preview"
            className="self-end mb-3 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Study note full view"
            className="max-w-full max-h-[82vh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};
