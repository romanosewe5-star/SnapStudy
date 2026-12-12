import { useCallback, useEffect, useMemo, useState } from "react";
import { AboutModal } from "./components/AboutModal";
import { ActiveChatScreen } from "./components/ActiveChatScreen";
import { AddStudyPartnerModal } from "./components/AddStudyPartnerModal";
import { BrainBreakScreen } from "./components/BrainBreakScreen";
import { CreateGroupModal } from "./components/CreateGroupModal";
import { HomeScreen } from "./components/HomeScreen";
import { ProUpgradeModal } from "./components/ProUpgradeModal";
import { StatusViewerModal } from "./components/StatusViewerModal";
import { WallpaperModal } from "./components/WallpaperModal";
import type {
  BrainBreakState,
  ChatId,
  ChatMessage,
  DailyUsageState,
  Flashcard,
  HomeTab,
  IncomingBlitzChallenge,
  MockExam,
  MockExamQuestion,
  PdfExportUsageState,
  ProEntitlementState,
  ProUpgradeReason,
  QuotedMessageRef,
  QuizChallenge,
  StagedImage,
  StudyGroup,
  StudyMode,
  StudyPartner,
  StudyPoll,
  StudyStreak,
  TutorId,
  WallpaperId,
} from "./types/study";
import {
  buildStatusChannels,
  canDownloadPdf,
  canGenerateMockExam,
  createDefaultGroupMessages,
  createDefaultStudyGroups,
  createInitialChatsMap,
  createInitialDailyUsage,
  createInitialPdfUsage,
  createInitialProState,
  createInitialStreak,
  createInitialUnreadMap,
  DEFAULT_GROUP_BUDDIES,
  deriveFlashcardTopic,
  formatScheduledDateTime,
  getRemainingFreePdfExports,
  getTodayDateString,
  getTutorById,
  incrementPdfUsage,
  isTutorId,
  normalizeDailyUsage,
  normalizePdfUsage,
  parseFlashcards,
  parseJoinQueryParams,
  parseMcqFromText,
  recordStudyActivity,
  safeReadStorage,
  safeWriteStorage,
  shouldTriggerGroupAi,
  STORAGE_KEYS,
  submitChallengeAnswers,
  submitMockExamAnswers,
  toggleReactionOnList,
  voteOnPoll,
} from "./utils/studyLogic";
import {
  downloadChatPdf,
  downloadFlashcardsPdf,
  downloadMockExamPdf,
  downloadSavedGuidesPdf,
} from "./utils/pdfExport";
import {
  createInitialBrainBreakState,
  createPartnerWelcomeMessage,
  createStudyPartner,
  parseBlitzChallengeQueryParams,
  reconcileBrainBreakState,
  startBrainBreakSession,
} from "./utils/brainBreakLogic";

interface StudyApiResponse {
  reply?: string;
  error?: string;
}

interface ChallengeApiResponse {
  title?: string;
  questions?: QuizChallenge["questions"];
  error?: string;
}

interface MockExamApiResponse {
  title?: string;
  subject?: string;
  totalMarks?: number;
  questions?: MockExamQuestion[];
  error?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<HomeTab>("chats");
  const [activeChatId, setActiveChatId] = useState<ChatId | null>(null);
  const [pendingQuickSnap, setPendingQuickSnap] = useState<StagedImage | null>(null);
  const [loadingChatId, setLoadingChatId] = useState<ChatId | null>(null);

  const [wallpaperModalOpen, setWallpaperModalOpen] = useState(false);
  const [createGroupModalOpen, setCreateGroupModalOpen] = useState(false);
  const [addPartnerModalOpen, setAddPartnerModalOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [proModalReason, setProModalReason] = useState<ProUpgradeReason>("manual");
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [brainBreakOpen, setBrainBreakOpen] = useState(false);
  const [autoOpenMockExam, setAutoOpenMockExam] = useState(false);
  const [incomingBlitzChallenge, setIncomingBlitzChallenge] =
    useState<IncomingBlitzChallenge | null>(null);
  const [statusChannelIdx, setStatusChannelIdx] = useState<number | null>(null);

  const [wallpaper, setWallpaper] = useState<WallpaperId>(() =>
    safeReadStorage<WallpaperId>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.wallpaper,
      "beige"
    )
  );

  const [groups, setGroups] = useState<StudyGroup[]>(() => {
    const stored = safeReadStorage<StudyGroup[]>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.groups,
      []
    );
    return Array.isArray(stored) && stored.length > 0
      ? stored
      : createDefaultStudyGroups();
  });

  const [chatsById, setChatsById] = useState<Record<string, ChatMessage[]>>(() => {
    const storedGroups = safeReadStorage<StudyGroup[]>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.groups,
      []
    );
    const activeGroups =
      Array.isArray(storedGroups) && storedGroups.length > 0
        ? storedGroups
        : createDefaultStudyGroups();
    const defaults = createInitialChatsMap(Date.now(), activeGroups);
    const stored = safeReadStorage<Record<string, ChatMessage[]>>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.chats,
      {}
    );
    const merged: Record<string, ChatMessage[]> = { ...defaults };
    for (const [k, v] of Object.entries(stored)) {
      if (Array.isArray(v) && v.length > 0) {
        merged[k] = v;
      }
    }
    return merged;
  });

  const [unreadById, setUnreadById] = useState<Record<string, number>>(() => {
    const defaults = createInitialUnreadMap();
    const stored = safeReadStorage<Record<string, number>>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.unread,
      {}
    );
    return { ...defaults, ...stored };
  });

  const [flashcards, setFlashcards] = useState<Flashcard[]>(() => {
    const stored = safeReadStorage<Flashcard[]>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.flashcards,
      []
    );
    return Array.isArray(stored) ? stored : [];
  });

  const [streak, setStreak] = useState<StudyStreak>(() => {
    const stored = safeReadStorage<StudyStreak | null>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.streak,
      null
    );
    return stored && typeof stored.currentStreak === "number"
      ? stored
      : createInitialStreak();
  });

  const [dailyUsage, setDailyUsage] = useState<DailyUsageState>(() => {
    const stored = safeReadStorage<DailyUsageState | null>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.dailyUsage,
      null
    );
    return normalizeDailyUsage(stored, getTodayDateString());
  });

  const [proEntitlement, setProEntitlement] = useState<ProEntitlementState>(() => {
    const stored = safeReadStorage<ProEntitlementState | null>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.pro,
      null
    );
    return stored && typeof stored.isPro === "boolean"
      ? stored
      : createInitialProState();
  });

  const [pdfUsage, setPdfUsage] = useState<PdfExportUsageState>(() => {
    const stored = safeReadStorage<PdfExportUsageState | null>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.pdfExports,
      null
    );
    return normalizePdfUsage(stored);
  });

  const [studyPartners, setStudyPartners] = useState<StudyPartner[]>(() => {
    const stored = safeReadStorage<StudyPartner[]>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.studyPartners,
      []
    );
    return Array.isArray(stored) ? stored : [];
  });

  const [brainBreakState, setBrainBreakState] = useState<BrainBreakState>(() => {
    const stored = safeReadStorage<BrainBreakState | null>(
      typeof window !== "undefined" ? window.localStorage : null,
      STORAGE_KEYS.brainBreak,
      null
    );
    return reconcileBrainBreakState(stored, Date.now(), getTodayDateString());
  });

  // Handle ?join=GroupName&subject=Biology invite link auto-join
  useEffect(() => {
    if (typeof window === "undefined") return;
    const joinInfo = parseJoinQueryParams(window.location.search);
    if (!joinInfo) return;

    const existing = groups.find(
      (g) => g.name.toLowerCase() === joinInfo.groupName.toLowerCase()
    );
    const now = Date.now();

    if (existing) {
      const welcomeMsg: ChatMessage = {
        id: `join_welcome_${now}`,
        chatId: existing.id,
        sender: "system",
        text: `👋 Welcome! You joined "${existing.name}" (${existing.subject}) via invite link.`,
        timestamp: now,
        reactions: [],
      };
      setChatsById((prev) => ({
        ...prev,
        [existing.id]: [...(prev[existing.id] ?? []), welcomeMsg],
      }));
      setActiveChatId(existing.id);
      setUnreadById((prev) => ({ ...prev, [existing.id]: 0 }));
    } else {
      const newGroupId: `group_${string}` = `group_${now}`;
      const newGroup: StudyGroup = {
        id: newGroupId,
        name: joinInfo.groupName,
        subject: joinInfo.subject,
        scheduledAt: now + 30 * 60 * 1000,
        participants: DEFAULT_GROUP_BUDDIES,
        createdAt: now,
      };
      const welcomeMsg: ChatMessage = {
        id: `join_welcome_${now}`,
        chatId: newGroupId,
        sender: "system",
        text: `👋 Welcome to "${newGroup.name}" (${newGroup.subject})! You joined via a friend's invite link. Type @SnapStudy or share notes anytime.`,
        timestamp: now,
        reactions: [],
      };
      setGroups((prev) => [newGroup, ...prev]);
      setChatsById((prev) => ({
        ...prev,
        [newGroupId]: [welcomeMsg],
      }));
      setUnreadById((prev) => ({ ...prev, [newGroupId]: 0 }));
      setActiveChatId(newGroupId);
    }

    window.history.replaceState({}, "", window.location.pathname);
    // Run once on initial mount for query string invites
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle ?blitzScore=85&blitzDeck=science&blitzFrom=Alex incoming Brain Break challenge links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const blitzInfo = parseBlitzChallengeQueryParams(window.location.search);
    if (!blitzInfo) return;

    setIncomingBlitzChallenge(blitzInfo);
    setBrainBreakState((prev) =>
      startBrainBreakSession(prev, proEntitlement.isPro, Date.now(), getTodayDateString())
        .state
    );
    setBrainBreakOpen(true);
    window.history.replaceState({}, "", window.location.pathname);
    // Run once on initial mount for blitz challenge deep-links
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.wallpaper, wallpaper);
  }, [wallpaper]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.groups, groups);
  }, [groups]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.unread, unreadById);
  }, [unreadById]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.flashcards, flashcards);
  }, [flashcards]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.streak, streak);
  }, [streak]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.dailyUsage, dailyUsage);
  }, [dailyUsage]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.pro, proEntitlement);
  }, [proEntitlement]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.pdfExports, pdfUsage);
  }, [pdfUsage]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.studyPartners, studyPartners);
  }, [studyPartners]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    safeWriteStorage(window.localStorage, STORAGE_KEYS.brainBreak, brainBreakState);
  }, [brainBreakState]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const trimmed: Record<string, ChatMessage[]> = {};
    for (const [k, list] of Object.entries(chatsById)) {
      trimmed[k] = list.slice(-40);
    }
    const ok = safeWriteStorage(window.localStorage, STORAGE_KEYS.chats, trimmed);
    if (!ok) {
      const compact: Record<string, ChatMessage[]> = {};
      for (const [k, list] of Object.entries(trimmed)) {
        compact[k] = list.slice(-20).map((m) => ({
          ...m,
          imageDataUrl: undefined,
          audioDataUrl: undefined,
          retryPayload: undefined,
        }));
      }
      safeWriteStorage(window.localStorage, STORAGE_KEYS.chats, compact);
    }
  }, [chatsById]);

  const starredMessages = useMemo(() => {
    const all = Object.values(chatsById).flat();
    return all
      .filter((m) => m.starred && !m.isError && m.sender !== "system")
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [chatsById]);

  const statusChannels = useMemo(
    () => buildStatusChannels(streak, flashcards.length, starredMessages.length),
    [streak, flashcards.length, starredMessages.length]
  );

  const remainingFreePdfExports = getRemainingFreePdfExports(
    pdfUsage,
    proEntitlement.isPro
  );

  const openProModal = (reason: ProUpgradeReason = "manual") => {
    setProModalReason(reason);
    setProModalOpen(true);
  };

  const handleActivatePro = (planLabel: string) => {
    setProEntitlement({
      isPro: true,
      activatedAt: Date.now(),
      planLabel,
    });
  };

  const handleGuardedPdfExport = (exportFn: () => void) => {
    if (!canDownloadPdf(pdfUsage, proEntitlement.isPro)) {
      openProModal("pdf_limit");
      return;
    }
    exportFn();
    if (!proEntitlement.isPro) {
      setPdfUsage((prev) => incrementPdfUsage(prev));
    }
  };

  const handleRequestCreateGroup = () => {
    setCreateGroupModalOpen(true);
  };

  const handleOpenMockExamShortcut = () => {
    if (!canGenerateMockExam(proEntitlement.isPro)) {
      openProModal("mock_exam");
      return;
    }
    setAutoOpenMockExam(true);
    openChat("general");
  };

  const handleOpenBrainBreak = () => {
    setBrainBreakState((prev) => {
      const { state } = startBrainBreakSession(
        prev,
        proEntitlement.isPro,
        Date.now(),
        getTodayDateString()
      );
      return state;
    });
    setBrainBreakOpen(true);
  };

  const handleTickBreakExpiry = useCallback(() => {
    setBrainBreakState((prev) => {
      const next = reconcileBrainBreakState(
        prev,
        Date.now(),
        getTodayDateString()
      );
      if (
        next.activeSessionEndsAt === prev.activeSessionEndsAt &&
        next.cooldownEndsAt === prev.cooldownEndsAt &&
        next.sessionsUsedToday === prev.sessionsUsedToday &&
        next.date === prev.date
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const handleUpdateBestScores = useCallback(
    (scores: { bestBlitzScore?: number; bestUnscrambleScore?: number }) => {
      setBrainBreakState((prev) => ({
        ...prev,
        bestBlitzScore: Math.max(
          prev.bestBlitzScore,
          scores.bestBlitzScore ?? 0
        ),
        bestUnscrambleScore: Math.max(
          prev.bestUnscrambleScore,
          scores.bestUnscrambleScore ?? 0
        ),
      }));
    },
    []
  );

  const handleAddStudyPartner = (name: string, subject: string): StudyPartner => {
    const partner = createStudyPartner(name, subject);
    setStudyPartners((prev) => [partner, ...prev]);
    setChatsById((prev) => ({
      ...prev,
      [partner.id]: [createPartnerWelcomeMessage(partner)],
    }));
    setUnreadById((prev) => ({ ...prev, [partner.id]: 0 }));
    return partner;
  };

  const handleSendPartnerChallenge = (
    partnerId: StudyPartner["id"],
    score: number,
    deckLabel: string
  ) => {
    const msg: ChatMessage = {
      id: `blitz_ch_${Date.now()}`,
      chatId: partnerId,
      sender: "student",
      senderLabel: "You",
      text: `⚔️ Brain Break Blitz Challenge! I scored **${score} pts** in 60-Second Concept Blitz (${deckLabel}). Beat my score during your next 3-min study break!`,
      timestamp: Date.now(),
      reactions: [],
    };
    setChatsById((prev) => ({
      ...prev,
      [partnerId]: [...(prev[partnerId] ?? []), msg],
    }));
  };

  const openChat = (chatId: ChatId) => {
    setActiveChatId(chatId);
    setUnreadById((prev) => ({ ...prev, [chatId]: 0 }));
  };

  const requestAiReply = async (payload: {
    chatId: ChatId;
    tutorId: TutorId | "group";
    studyMode?: StudyMode;
    groupName?: string;
    groupSubject?: string;
    prompt: string;
    imageBase64?: string;
    imageMimeType?: string;
    audioBase64?: string;
    audioMimeType?: string;
    quotedText?: string;
    historySnapshot: ChatMessage[];
  }) => {
    const {
      chatId,
      tutorId,
      studyMode,
      groupName,
      groupSubject,
      prompt,
      imageBase64,
      imageMimeType,
      audioBase64,
      audioMimeType,
      quotedText,
      historySnapshot,
    } = payload;

    setLoadingChatId(chatId);
    try {
      const historyForApi = historySnapshot
        .filter(
          (m) =>
            !m.isError &&
            m.sender !== "system" &&
            !m.id.startsWith("init_") &&
            !m.poll &&
            !m.challenge &&
            !m.mockExam
        )
        .slice(-8)
        .map((m) => ({
          role: m.sender === "student" ? ("user" as const) : ("model" as const),
          text:
            m.text ||
            (m.imageDataUrl
              ? "[Photo of study notes]"
              : m.audioDataUrl
                ? "[Voice note]"
                : ""),
        }));

      const res = await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tutorId,
          studyMode,
          groupName,
          groupSubject,
          prompt,
          imageBase64,
          imageMimeType,
          audioBase64,
          audioMimeType,
          quotedText,
          history: historyForApi,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as StudyApiResponse;

      if (!res.ok || !data.reply) {
        const errBubble: ChatMessage = {
          id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          chatId,
          sender: "tutor",
          senderLabel: tutorId === "group" ? "@SnapStudy" : getTutorById(tutorId).name,
          text:
            data.error ||
            `Request failed (HTTP ${res.status}). Please tap Retry.`,
          timestamp: Date.now(),
          reactions: [],
          isError: true,
          retryPayload: {
            prompt,
            chatId,
            tutorId,
            imageBase64,
            imageMimeType,
            audioBase64,
            audioMimeType,
            quotedText,
          },
        };
        setChatsById((prev) => ({
          ...prev,
          [chatId]: [...(prev[chatId] ?? []), errBubble],
        }));
        return;
      }

      let parsedCount = 0;
      if (tutorId === "flashcards" || studyMode === "flashcards") {
        const topic = deriveFlashcardTopic(prompt, Boolean(imageBase64));
        const newCards = parseFlashcards(data.reply, topic);
        if (newCards.length > 0) {
          parsedCount = newCards.length;
          setFlashcards((prev) => [...newCards, ...prev]);
        }
      }

      const tutorBubble: ChatMessage = {
        id: `tutor_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        chatId,
        sender: "tutor",
        senderLabel:
          tutorId === "group" ? "@SnapStudy 🤖" : getTutorById(tutorId).name,
        text: data.reply,
        timestamp: Date.now(),
        reactions: [],
        parsedFlashcardCount: parsedCount > 0 ? parsedCount : undefined,
      };

      setChatsById((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), tutorBubble],
      }));

      setActiveChatId((currentOpen) => {
        if (currentOpen !== chatId) {
          setUnreadById((prev) => ({
            ...prev,
            [chatId]: (prev[chatId] ?? 0) + 1,
          }));
        }
        return currentOpen;
      });
    } catch {
      const errBubble: ChatMessage = {
        id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        chatId,
        sender: "tutor",
        senderLabel: tutorId === "group" ? "@SnapStudy 🤖" : undefined,
        text: "Network error reaching SnapStudy Tutor. Please tap Retry.",
        timestamp: Date.now(),
        reactions: [],
        isError: true,
        retryPayload: {
          prompt,
          chatId,
          tutorId,
          imageBase64,
          imageMimeType,
          audioBase64,
          audioMimeType,
          quotedText,
        },
      };
      setChatsById((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), errBubble],
      }));
    } finally {
      setLoadingChatId(null);
    }
  };

  const handleSendInChat = async (
    chatId: ChatId,
    payload: {
      promptText: string;
      image: StagedImage | null;
      quotedMessage: QuotedMessageRef | null;
      studyMode?: StudyMode;
      audioDataUrl?: string;
      audioBase64?: string;
      audioMimeType?: string;
      audioDurationSec?: number;
    }
  ): Promise<boolean> => {
    const triggersAi =
      isTutorId(chatId) ||
      shouldTriggerGroupAi(payload.promptText, Boolean(payload.image));

    setPendingQuickSnap(null);

    const studentBubble: ChatMessage = {
      id: `student_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      chatId,
      sender: "student",
      text: payload.promptText,
      timestamp: Date.now(),
      imageDataUrl: payload.image?.dataUrl,
      audioDataUrl: payload.audioDataUrl,
      audioDurationSec: payload.audioDurationSec,
      quotedMessage: payload.quotedMessage ?? undefined,
      reactions: [],
    };

    const nextList = [...(chatsById[chatId] ?? []), studentBubble];
    setChatsById((prev) => ({
      ...prev,
      [chatId]: nextList,
    }));

    if (isTutorId(chatId)) {
      setStreak((prev) => recordStudyActivity(prev));
      await requestAiReply({
        chatId,
        tutorId: chatId,
        studyMode: payload.studyMode,
        prompt: payload.promptText,
        imageBase64: payload.image?.base64,
        imageMimeType: payload.image?.mimeType,
        audioBase64: payload.audioBase64,
        audioMimeType: payload.audioMimeType,
        quotedText: payload.quotedMessage?.snippet,
        historySnapshot: nextList,
      });
    } else {
      const grp = groups.find((g) => g.id === chatId);
      const partner = studyPartners.find((p) => p.id === chatId);
      if (triggersAi) {
        setStreak((prev) => recordStudyActivity(prev));
        await requestAiReply({
          chatId,
          tutorId: "group",
          studyMode: payload.studyMode,
          groupName: grp?.name ?? (partner ? `1-on-1 with ${partner.name}` : undefined),
          groupSubject: grp?.subject ?? partner?.subject,
          prompt: payload.promptText,
          imageBase64: payload.image?.base64,
          imageMimeType: payload.image?.mimeType,
          audioBase64: payload.audioBase64,
          audioMimeType: payload.audioMimeType,
          quotedText: payload.quotedMessage?.snippet,
          historySnapshot: nextList,
        });
      }
    }

    return true;
  };

  const handleGenerateChallenge = async (
    chatId: ChatId,
    payload: { topic: string; image: StagedImage | null }
  ) => {
    const grp = !isTutorId(chatId)
      ? groups.find((g) => g.id === chatId)
      : undefined;
    setLoadingChatId(chatId);
    setStreak((prev) => recordStudyActivity(prev));

    try {
      const res = await fetch("/api/quiz-challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: payload.topic,
          groupSubject: grp?.subject ?? "General Studies",
          imageBase64: payload.image?.base64,
          imageMimeType: payload.image?.mimeType,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as ChallengeApiResponse;

      if (!res.ok || !data.questions || data.questions.length === 0) {
        const errMsg: ChatMessage = {
          id: `err_ch_${Date.now()}`,
          chatId,
          sender: "tutor",
          senderLabel: "@SnapStudy 🤖",
          text: data.error || "Could not generate Quiz Challenge.",
          timestamp: Date.now(),
          reactions: [],
          isError: true,
        };
        setChatsById((prev) => ({
          ...prev,
          [chatId]: [...(prev[chatId] ?? []), errMsg],
        }));
        return;
      }

      const challengeMsg: ChatMessage = {
        id: `challenge_${Date.now()}`,
        chatId,
        sender: "tutor",
        senderLabel: grp ? "@SnapStudy Challenge 🏆" : "Quiz Challenge 🏆",
        text: "",
        timestamp: Date.now(),
        reactions: [],
        challenge: {
          title: data.title || payload.topic || "Study Quiz Challenge",
          questions: data.questions,
          selectedAnswers: {},
          submitted: false,
          leaderboard: [],
        },
      };
      setChatsById((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), challengeMsg],
      }));
    } catch {
      const errMsg: ChatMessage = {
        id: `err_ch_${Date.now()}`,
        chatId,
        sender: "tutor",
        text: "Network error generating quiz challenge.",
        timestamp: Date.now(),
        reactions: [],
        isError: true,
      };
      setChatsById((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), errMsg],
      }));
    } finally {
      setLoadingChatId(null);
    }
  };

  const handleGenerateMockExam = async (
    chatId: ChatId,
    payload: { topic: string; subject: string; image: StagedImage | null }
  ) => {
    if (!canGenerateMockExam(proEntitlement.isPro)) {
      openProModal("mock_exam");
      return;
    }

    setLoadingChatId(chatId);
    setStreak((prev) => recordStudyActivity(prev));

    try {
      const res = await fetch("/api/mock-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: payload.topic,
          subject: payload.subject,
          imageBase64: payload.image?.base64,
          imageMimeType: payload.image?.mimeType,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as MockExamApiResponse;

      if (!res.ok || !data.questions || data.questions.length === 0) {
        const errMsg: ChatMessage = {
          id: `err_exam_${Date.now()}`,
          chatId,
          sender: "tutor",
          senderLabel: "SnapStudy Pro Exam 📝",
          text: data.error || "Could not generate 20-Question Mock Exam.",
          timestamp: Date.now(),
          reactions: [],
          isError: true,
        };
        setChatsById((prev) => ({
          ...prev,
          [chatId]: [...(prev[chatId] ?? []), errMsg],
        }));
        return;
      }

      const now = Date.now();
      const exam: MockExam = {
        title: data.title || `${payload.topic || "Comprehensive"} Mock Exam`,
        subject: data.subject || payload.subject || "General Studies",
        totalMarks: data.totalMarks || data.questions.length,
        questions: data.questions,
        selectedAnswers: {},
        submitted: false,
        createdAt: now,
      };

      const examMsg: ChatMessage = {
        id: `exam_${now}`,
        chatId,
        sender: "tutor",
        senderLabel: "SnapStudy Pro Exam 👑",
        text: "",
        timestamp: now,
        reactions: [],
        mockExam: exam,
      };
      setChatsById((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), examMsg],
      }));
    } catch {
      const errMsg: ChatMessage = {
        id: `err_exam_${Date.now()}`,
        chatId,
        sender: "tutor",
        text: "Network error generating 20-Question Mock Exam.",
        timestamp: Date.now(),
        reactions: [],
        isError: true,
      };
      setChatsById((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] ?? []), errMsg],
      }));
    } finally {
      setLoadingChatId(null);
    }
  };

  const handleSubmitMockExam = (
    chatId: ChatId,
    messageId: string,
    selectedAnswers: Record<number, number>
  ) => {
    setChatsById((prev) => ({
      ...prev,
      [chatId]: (prev[chatId] ?? []).map((m) =>
        m.id === messageId && m.mockExam
          ? {
              ...m,
              mockExam: submitMockExamAnswers(m.mockExam, selectedAnswers),
            }
          : m
      ),
    }));
  };

  const handleConvertMessageToChallenge = (
    chatId: ChatId,
    message: ChatMessage
  ) => {
    const title = isTutorId(chatId)
      ? `${getTutorById(chatId).shortLabel} Challenge`
      : groups.find((g) => g.id === chatId)?.name ?? "Group Quiz Challenge";
    const parsed = parseMcqFromText(message.text, title);
    if (!parsed) return;

    const challengeMsg: ChatMessage = {
      id: `challenge_${Date.now()}`,
      chatId,
      sender: "tutor",
      senderLabel: "Interactive Quiz Challenge 🏆",
      text: "",
      timestamp: Date.now(),
      reactions: [],
      challenge: parsed,
    };
    setChatsById((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] ?? []), challengeMsg],
    }));
  };

  const handleCreatePoll = (chatId: ChatId, poll: StudyPoll) => {
    const pollMsg: ChatMessage = {
      id: `poll_${Date.now()}`,
      chatId,
      sender: "student",
      senderLabel: "You",
      text: "",
      timestamp: Date.now(),
      reactions: [],
      poll,
    };
    setChatsById((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] ?? []), pollMsg],
    }));
  };

  const handleVotePoll = (
    chatId: ChatId,
    messageId: string,
    optionId: string
  ) => {
    setChatsById((prev) => ({
      ...prev,
      [chatId]: (prev[chatId] ?? []).map((m) =>
        m.id === messageId && m.poll
          ? { ...m, poll: voteOnPoll(m.poll, optionId) }
          : m
      ),
    }));
  };

  const handleSubmitChallenge = (
    chatId: ChatId,
    messageId: string,
    selectedAnswers: Record<number, number>
  ) => {
    setChatsById((prev) => ({
      ...prev,
      [chatId]: (prev[chatId] ?? []).map((m) =>
        m.id === messageId && m.challenge
          ? {
              ...m,
              challenge: submitChallengeAnswers(m.challenge, selectedAnswers),
            }
          : m
      ),
    }));
  };

  const handleCreateGroup = (payload: {
    name: string;
    subject: string;
    scheduledAt: number;
  }) => {
    const now = Date.now();
    const newGroup: StudyGroup = {
      id: `group_${now}`,
      name: payload.name,
      subject: payload.subject,
      scheduledAt: payload.scheduledAt,
      participants: DEFAULT_GROUP_BUDDIES,
      createdAt: now,
    };
    setGroups((prev) => [newGroup, ...prev]);
    setChatsById((prev) => ({
      ...prev,
      [newGroup.id]: createDefaultGroupMessages(newGroup, now),
    }));
    setUnreadById((prev) => ({ ...prev, [newGroup.id]: 0 }));
    setActiveTab("groups");
  };

  const handleUpdateGroupSchedule = (chatId: ChatId, scheduledAt: number) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === chatId ? { ...g, scheduledAt } : g))
    );
    const sysMsg: ChatMessage = {
      id: `sched_${Date.now()}`,
      chatId,
      sender: "system",
      text: `📅 Study session rescheduled for ${formatScheduledDateTime(scheduledAt)}.`,
      timestamp: Date.now(),
      reactions: [],
    };
    setChatsById((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] ?? []), sysMsg],
    }));
  };

  const handleRetryMessage = async (errorMessage: ChatMessage) => {
    if (!errorMessage.retryPayload || loadingChatId) return;
    const rp = errorMessage.retryPayload;
    const filtered = (chatsById[rp.chatId] ?? []).filter(
      (m) => m.id !== errorMessage.id
    );
    setChatsById((prev) => ({
      ...prev,
      [rp.chatId]: filtered,
    }));
    const grp = !isTutorId(rp.chatId)
      ? groups.find((g) => g.id === rp.chatId)
      : undefined;
    await requestAiReply({
      chatId: rp.chatId,
      tutorId: rp.tutorId,
      groupName: grp?.name,
      groupSubject: grp?.subject,
      prompt: rp.prompt,
      imageBase64: rp.imageBase64,
      imageMimeType: rp.imageMimeType,
      audioBase64: rp.audioBase64,
      audioMimeType: rp.audioMimeType,
      quotedText: rp.quotedText,
      historySnapshot: filtered,
    });
  };

  const handleToggleReaction = (
    chatId: ChatId,
    messageId: string,
    emoji: string
  ) => {
    setChatsById((prev) => ({
      ...prev,
      [chatId]: (prev[chatId] ?? []).map((m) =>
        m.id === messageId
          ? { ...m, reactions: toggleReactionOnList(m.reactions ?? [], emoji) }
          : m
      ),
    }));
  };

  const handleToggleStar = (chatId: ChatId, messageId: string) => {
    setChatsById((prev) => ({
      ...prev,
      [chatId]: (prev[chatId] ?? []).map((m) =>
        m.id === messageId ? { ...m, starred: !m.starred } : m
      ),
    }));
  };

  const handleDeleteMessage = (chatId: ChatId, messageId: string) => {
    setChatsById((prev) => ({
      ...prev,
      [chatId]: (prev[chatId] ?? []).filter((m) => m.id !== messageId),
    }));
  };

  const handleClearChat = (chatId: ChatId) => {
    if (isTutorId(chatId)) {
      const fresh = createInitialChatsMap(Date.now(), [])[chatId];
      setChatsById((prev) => ({ ...prev, [chatId]: fresh }));
    } else {
      const grp = groups.find((g) => g.id === chatId);
      if (grp) {
        setChatsById((prev) => ({
          ...prev,
          [chatId]: createDefaultGroupMessages(grp),
        }));
      } else {
        const partner = studyPartners.find((p) => p.id === chatId);
        if (partner) {
          setChatsById((prev) => ({
            ...prev,
            [chatId]: [createPartnerWelcomeMessage(partner)],
          }));
        }
      }
    }
  };

  const handleClearAllData = () => {
    const defaultGroups = createDefaultStudyGroups();
    setGroups(defaultGroups);
    setStudyPartners([]);
    setChatsById(createInitialChatsMap(Date.now(), defaultGroups));
    setUnreadById(createInitialUnreadMap(defaultGroups));
    setFlashcards([]);
    setStreak(createInitialStreak());
    setDailyUsage(createInitialDailyUsage());
    setPdfUsage(createInitialPdfUsage());
    setBrainBreakState(createInitialBrainBreakState());
    setWallpaper("beige");
    setBrainBreakOpen(false);
    setActiveChatId(null);
    setActiveTab("chats");
  };

  const handleQuickSnap = (chatId: ChatId, image: StagedImage) => {
    setPendingQuickSnap(image);
    openChat(chatId);
  };

  const activeTutor =
    activeChatId && isTutorId(activeChatId)
      ? getTutorById(activeChatId)
      : undefined;
  const activeGroup =
    activeChatId && !isTutorId(activeChatId)
      ? groups.find((g) => g.id === activeChatId)
      : undefined;
  const activePartner =
    activeChatId && activeChatId.startsWith("partner_")
      ? studyPartners.find((p) => p.id === activeChatId)
      : undefined;

  return (
    <div className="min-h-[100dvh] w-full bg-[#D1D7DB] flex justify-center items-stretch">
      <main className="w-full max-w-[480px] h-[100dvh] bg-white flex flex-col overflow-hidden sm:shadow-[0_12px_40px_rgba(11,20,26,0.2)] sm:border-x sm:border-black/10 relative">
        {brainBreakOpen ? (
          <BrainBreakScreen
            brainBreakState={brainBreakState}
            isPro={proEntitlement.isPro}
            flashcards={flashcards}
            studyPartners={studyPartners}
            incomingChallenge={incomingBlitzChallenge}
            onDismissIncomingChallenge={() => setIncomingBlitzChallenge(null)}
            onTickBreakExpiry={handleTickBreakExpiry}
            onUpdateBestScores={handleUpdateBestScores}
            onAddStudyPartner={handleAddStudyPartner}
            onSendPartnerChallenge={handleSendPartnerChallenge}
            onBack={() => setBrainBreakOpen(false)}
          />
        ) : activeChatId && (activeTutor || activeGroup || activePartner) ? (
          <ActiveChatScreen
            mode={activeGroup ? "group" : activePartner ? "partner" : "tutor"}
            tutor={activeTutor}
            group={activeGroup}
            partner={activePartner}
            messages={chatsById[activeChatId] ?? []}
            wallpaper={wallpaper}
            isLoading={loadingChatId === activeChatId}
            initialStagedImage={pendingQuickSnap}
            isPro={proEntitlement.isPro}
            remainingFreePdfExports={remainingFreePdfExports}
            autoOpenMockExam={autoOpenMockExam}
            onClearAutoOpenMockExam={() => setAutoOpenMockExam(false)}
            onOpenProModal={openProModal}
            onOpenAboutModal={() => setAboutModalOpen(true)}
            onOpenBrainBreak={handleOpenBrainBreak}
            onBack={() => {
              setPendingQuickSnap(null);
              setActiveChatId(null);
            }}
            onSendMessage={(payload) =>
              handleSendInChat(activeChatId, payload)
            }
            onCreatePoll={(poll) => handleCreatePoll(activeChatId, poll)}
            onVotePoll={(messageId, optionId) =>
              handleVotePoll(activeChatId, messageId, optionId)
            }
            onGenerateChallenge={(payload) =>
              handleGenerateChallenge(activeChatId, payload)
            }
            onGenerateMockExam={(payload) =>
              handleGenerateMockExam(activeChatId, payload)
            }
            onSubmitMockExam={(messageId, selected) =>
              handleSubmitMockExam(activeChatId, messageId, selected)
            }
            onExportChatPdf={(title, msgs) =>
              handleGuardedPdfExport(() => downloadChatPdf(title, msgs))
            }
            onExportSingleMockExamPdf={(exam) =>
              handleGuardedPdfExport(() => downloadMockExamPdf(exam))
            }
            onConvertMessageToChallenge={(msg) =>
              handleConvertMessageToChallenge(activeChatId, msg)
            }
            onSubmitChallenge={(messageId, selected) =>
              handleSubmitChallenge(activeChatId, messageId, selected)
            }
            onUpdateGroupSchedule={(ts) =>
              handleUpdateGroupSchedule(activeChatId, ts)
            }
            onRetryMessage={handleRetryMessage}
            onToggleReaction={(messageId, emoji) =>
              handleToggleReaction(activeChatId, messageId, emoji)
            }
            onToggleStar={(messageId) =>
              handleToggleStar(activeChatId, messageId)
            }
            onDeleteMessage={(messageId) =>
              handleDeleteMessage(activeChatId, messageId)
            }
            onClearChat={() => handleClearChat(activeChatId)}
            onOpenWallpaperModal={() => setWallpaperModalOpen(true)}
            onOpenFlashcardsTab={() => {
              setActiveChatId(null);
              setActiveTab("flashcards");
            }}
          />
        ) : (
          <HomeScreen
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            chatsById={chatsById}
            unreadById={unreadById}
            groups={groups}
            studyPartners={studyPartners}
            flashcards={flashcards}
            starredMessages={starredMessages}
            streak={streak}
            statusChannels={statusChannels}
            brainBreakState={brainBreakState}
            onOpenChat={openChat}
            onOpenBrainBreak={handleOpenBrainBreak}
            onOpenAddPartner={() => setAddPartnerModalOpen(true)}
            onOpenStatusChannel={setStatusChannelIdx}
            onOpenWallpaperModal={() => setWallpaperModalOpen(true)}
            onOpenCreateGroup={handleRequestCreateGroup}
            onClearAllData={handleClearAllData}
            onClearFlashcards={() => setFlashcards([])}
            onUnstarMessage={handleToggleStar}
            onSendQuickSnap={handleQuickSnap}
            isPro={proEntitlement.isPro}
            remainingFreePdfExports={remainingFreePdfExports}
            onExportFlashcardsPdf={() =>
              handleGuardedPdfExport(() => downloadFlashcardsPdf(flashcards))
            }
            onExportSavedPdf={() =>
              handleGuardedPdfExport(() =>
                downloadSavedGuidesPdf(starredMessages, (cid) =>
                  isTutorId(cid)
                    ? getTutorById(cid).shortLabel
                    : groups.find((g) => g.id === cid)?.name ?? "Study Chat"
                )
              )
            }
            onOpenMockExamShortcut={handleOpenMockExamShortcut}
            onOpenProModal={openProModal}
            onOpenAboutModal={() => setAboutModalOpen(true)}
          />
        )}

        <CreateGroupModal
          open={createGroupModalOpen}
          onClose={() => setCreateGroupModalOpen(false)}
          onCreate={handleCreateGroup}
        />

        <AddStudyPartnerModal
          open={addPartnerModalOpen}
          onClose={() => setAddPartnerModalOpen(false)}
          onAdd={(name, subject) => {
            handleAddStudyPartner(name, subject);
          }}
        />

        <ProUpgradeModal
          open={proModalOpen}
          reason={proModalReason}
          isPro={proEntitlement.isPro}
          onClose={() => setProModalOpen(false)}
          onActivatePro={handleActivatePro}
        />

        <AboutModal
          open={aboutModalOpen}
          isPro={proEntitlement.isPro}
          planLabel={proEntitlement.planLabel}
          onClose={() => setAboutModalOpen(false)}
          onOpenUpgrade={() => openProModal("manual")}
        />

        <WallpaperModal
          open={wallpaperModalOpen}
          currentWallpaper={wallpaper}
          onSelect={setWallpaper}
          onClose={() => setWallpaperModalOpen(false)}
        />

        <StatusViewerModal
          channels={statusChannels}
          initialChannelIndex={statusChannelIdx}
          onClose={() => setStatusChannelIdx(null)}
        />
      </main>
    </div>
  );
}
