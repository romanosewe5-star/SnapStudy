import React, { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Camera,
  CheckCheck,
  MoreVertical,
  Pin,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import type {
  BrainBreakState,
  ChatId,
  ChatMessage,
  Flashcard,
  HomeTab,
  ProUpgradeReason,
  StagedImage,
  StatusChannel,
  StudyGroup,
  StudyPartner,
  StudyStreak,
} from "../types/study";
import {
  buildMessagePreview,
  filterGroupsBySearch,
  filterTutorsBySearch,
  formatChatTimestamp,
  formatSessionCountdown,
  SAMPLE_BIOLOGY_IMAGE_URL,
  TUTORS,
} from "../utils/studyLogic";
import { FlashcardsTab } from "./FlashcardsTab";
import { GroupsTab } from "./GroupsTab";
import { StarredTab } from "./StarredTab";
import { TutorAvatar } from "./TutorAvatar";
import { UpdatesTab } from "./UpdatesTab";

interface HomeScreenProps {
  activeTab: HomeTab;
  onSelectTab: (tab: HomeTab) => void;
  chatsById: Record<string, ChatMessage[]>;
  unreadById: Record<string, number>;
  groups: StudyGroup[];
  studyPartners: StudyPartner[];
  flashcards: Flashcard[];
  starredMessages: ChatMessage[];
  streak: StudyStreak;
  statusChannels: StatusChannel[];
  brainBreakState: BrainBreakState;
  onOpenChat: (chatId: ChatId) => void;
  onOpenBrainBreak: () => void;
  onOpenAddPartner: () => void;
  onOpenStatusChannel: (index: number) => void;
  onOpenWallpaperModal: () => void;
  onOpenCreateGroup: () => void;
  onClearAllData: () => void;
  onClearFlashcards: () => void;
  onUnstarMessage: (chatId: ChatId, messageId: string) => void;
  onSendQuickSnap: (chatId: ChatId, image: StagedImage) => void;
  isPro: boolean;
  remainingFreePdfExports: number;
  onExportFlashcardsPdf: () => void;
  onExportSavedPdf: () => void;
  onOpenMockExamShortcut: () => void;
  onOpenProModal: (reason?: ProUpgradeReason) => void;
  onOpenAboutModal: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  activeTab,
  onSelectTab,
  chatsById,
  unreadById,
  groups,
  studyPartners,
  flashcards,
  starredMessages,
  streak,
  statusChannels,
  brainBreakState,
  onOpenChat,
  onOpenBrainBreak,
  onOpenAddPartner,
  onOpenStatusChannel,
  onOpenWallpaperModal,
  onOpenCreateGroup,
  onClearAllData,
  onClearFlashcards,
  onUnstarMessage,
  onSendQuickSnap,
  isPro,
  remainingFreePdfExports,
  onExportFlashcardsPdf,
  onExportSavedPdf,
  onOpenMockExamShortcut,
  onOpenProModal,
  onOpenAboutModal,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [fabMenuOpen, setFabMenuOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [snapSheetOpen, setSnapSheetOpen] = useState(false);
  const [pendingSnapImage, setPendingSnapImage] = useState<StagedImage | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const filteredTutors = filterTutorsBySearch(TUTORS, chatsById, searchQuery);
  const filteredGroups = filterGroupsBySearch(groups, chatsById, searchQuery);
  const qLower = searchQuery.trim().toLowerCase();
  const filteredPartners = qLower
    ? studyPartners.filter(
        (p) =>
          p.name.toLowerCase().includes(qLower) ||
          p.subject.toLowerCase().includes(qLower)
      )
    : studyPartners;
  const totalUnreadChats = Object.values(unreadById).filter((n) => n > 0).length;

  const handleSnapFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      if (comma === -1) return;
      setPendingSnapImage({
        dataUrl: result,
        base64: result.slice(comma + 1),
        mimeType: file.type || "image/jpeg",
        fileName: file.name || "study-snap.jpg",
      });
      setSnapSheetOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSampleSnap = async () => {
    setLoadingSample(true);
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
        setPendingSnapImage({
          dataUrl,
          base64: dataUrl.slice(comma + 1),
          mimeType: blob.type || "image/jpeg",
          fileName: "biology-respiration-notes.jpg",
        });
      }
    } finally {
      setLoadingSample(false);
    }
  };

  const tabs: Array<{ id: HomeTab; label: string; badge?: number }> = [
    { id: "chats", label: "Chats", badge: totalUnreadChats },
    { id: "groups", label: "Groups", badge: groups.length },
    { id: "updates", label: "Updates" },
    { id: "flashcards", label: "Flashcards", badge: flashcards.length },
    { id: "starred", label: "Saved", badge: starredMessages.length },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0 relative bg-white">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleSnapFileSelected}
        className="hidden"
        aria-hidden="true"
      />

      {/* WhatsApp Top App Bar (#008069) */}
      <header className="bg-[#008069] text-white shrink-0 shadow-sm z-30">
        {searchOpen ? (
          <div className="px-2.5 py-2 flex items-center gap-2">
            <div className="flex-1 bg-white rounded-full px-3.5 py-1.5 flex items-center gap-2 text-[#111B21]">
              <Search className="w-4 h-4 text-[#54656F] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tutors, groups, or notes..."
                aria-label="Search chats and groups"
                className="w-full text-[14px] bg-transparent focus:outline-none placeholder:text-[#667781]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                  className="p-0.5 text-[#54656F] hover:text-[#111B21]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery("");
              }}
              className="px-2 py-1.5 text-[13px] font-semibold text-white/95 hover:bg-white/10 rounded-lg"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between px-3.5 pt-3 pb-2 gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display font-bold text-[20px] tracking-tight text-white truncate">
                SnapStudy
              </h1>
              <button
                type="button"
                onClick={() => onOpenProModal("manual")}
                aria-label={
                  isPro
                    ? "SnapStudy Pro active"
                    : remainingFreePdfExports > 0
                      ? "Free Forever plan with 1 free sample PDF. Upgrade to Pro"
                      : "Free plan. Upgrade to SnapStudy Pro"
                }
                data-testid="header-plan-pill"
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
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
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setSnapSheetOpen(true)}
                aria-label="Quick camera study snap"
                title="Quick Study Snap"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 transition-colors"
              >
                <Camera className="w-[20px] h-[20px]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  if (activeTab !== "chats") onSelectTab("chats");
                }}
                aria-label="Search chats"
                title="Search"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 transition-colors"
              >
                <Search className="w-[20px] h-[20px]" />
              </button>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-label="More options menu"
                  aria-expanded={menuOpen}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 transition-colors"
                >
                  <MoreVertical className="w-[20px] h-[20px]" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-11 w-64 bg-white text-[#111B21] rounded-xl shadow-lg border border-black/10 py-1.5 z-50"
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
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenMockExamShortcut();
                      }}
                      className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6] flex items-center justify-between gap-2"
                    >
                      <span>20-Q Mock Exam</span>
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
                        onOpenCreateGroup();
                      }}
                      className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                    >
                      New Study Group
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAddPartner();
                      }}
                      className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                    >
                      Add Study Partner
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectTab("starred");
                      }}
                      className="w-full px-4 py-2.5 text-left text-[14px] font-medium hover:bg-[#F5F6F6]"
                    >
                      Saved Study Guides
                    </button>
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
                    {!isPro && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenProModal("manual");
                        }}
                        className="w-full px-4 py-2.5 text-left text-[14px] font-semibold text-[#008069] hover:bg-[#E7F8F0]"
                      >
                        Upgrade to SnapStudy Pro 👑
                      </button>
                    )}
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
                        setConfirmClearOpen(true);
                      }}
                      className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-[#DC2626] hover:bg-[#FFF5F5]"
                    >
                      Clear Data
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 5-Tab WhatsApp Navigation Bar */}
        <nav aria-label="Home sections" role="tablist" className="grid grid-cols-5">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`relative flex items-center justify-center gap-1 min-h-[42px] px-0.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none ${
                  isActive ? "text-white" : "text-white/70 hover:text-white/95"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold tabular-nums ${
                      isActive
                        ? "bg-white text-[#008069]"
                        : "bg-white/25 text-white"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[3px] bg-white rounded-t-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Chats Tab: Pinned AI Subject Tutors + Study Partners + Study Groups */}
      {activeTab === "chats" && (
        <div className="flex-1 overflow-y-auto study-scroll bg-white relative pb-20">
          {filteredTutors.length === 0 &&
          filteredGroups.length === 0 &&
          filteredPartners.length === 0 ? (
            <div className="p-8 text-center text-[#667781] text-[14px]">
              No chats or study groups match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-black/5" data-testid="tutor-chat-list">
              {/* Pinned AI Tutors */}
              {filteredTutors.map((tutor) => {
                const msgs = chatsById[tutor.id] ?? [];
                const lastMsg = msgs[msgs.length - 1];
                const unread = unreadById[tutor.id] ?? 0;
                const preview = buildMessagePreview(lastMsg);

                return (
                  <button
                    key={tutor.id}
                    type="button"
                    onClick={() => onOpenChat(tutor.id)}
                    className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-[#F5F6F6] active:bg-[#EBECEE] text-left transition-colors"
                  >
                    <TutorAvatar
                      avatarUrl={tutor.avatarUrl}
                      name={tutor.name}
                      initials={tutor.initials}
                      accentColor={tutor.accentColor}
                      sizeClass="w-[50px] h-[50px]"
                      showOnlineDot={true}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="font-display font-bold text-[15px] text-[#111B21] truncate">
                            {tutor.name}
                          </span>
                          {tutor.verified && (
                            <BadgeCheck
                              className="w-4 h-4 text-[#25D366] fill-[#25D366] stroke-white shrink-0"
                              aria-label="Verified"
                            />
                          )}
                        </div>
                        <span
                          className={`text-[11.5px] tabular-nums shrink-0 ${
                            unread > 0
                              ? "text-[#25D366] font-semibold"
                              : "text-[#667781]"
                          }`}
                        >
                          {lastMsg ? formatChatTimestamp(lastMsg.timestamp) : ""}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0 text-[13px] text-[#667781]">
                          {lastMsg?.sender === "student" && (
                            <CheckCheck className="w-4 h-4 text-[#53BDEB] shrink-0" />
                          )}
                          <span className="truncate">{preview}</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {tutor.pinned && (
                            <Pin
                              className="w-3.5 h-3.5 text-[#8696A0] rotate-45"
                              aria-label="Pinned chat"
                            />
                          )}
                          {unread > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-white text-[11px] font-bold tabular-nums">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* Friend Study Groups in Chats List */}
              {filteredGroups.map((group) => {
                const msgs = chatsById[group.id] ?? [];
                const lastMsg = msgs[msgs.length - 1];
                const unread = unreadById[group.id] ?? 0;
                const preview = buildMessagePreview(lastMsg);
                const countdown = formatSessionCountdown(group.scheduledAt);

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => onOpenChat(group.id)}
                    className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-[#F5F6F6] active:bg-[#EBECEE] text-left transition-colors"
                  >
                    <div className="w-[50px] h-[50px] rounded-full bg-[#008069] text-white flex items-center justify-center shrink-0 border border-black/10">
                      <Users className="w-6 h-6" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-display font-bold text-[15px] text-[#111B21] truncate">
                            {group.name}
                          </span>
                          <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-[#E7F8F0] text-[#008069] shrink-0">
                            {countdown.label}
                          </span>
                        </div>
                        <span
                          className={`text-[11.5px] tabular-nums shrink-0 ${
                            unread > 0
                              ? "text-[#25D366] font-semibold"
                              : "text-[#667781]"
                          }`}
                        >
                          {lastMsg ? formatChatTimestamp(lastMsg.timestamp) : ""}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0 text-[13px] text-[#667781]">
                          {lastMsg?.sender === "student" && (
                            <CheckCheck className="w-4 h-4 text-[#53BDEB] shrink-0" />
                          )}
                          <span className="truncate">{preview}</span>
                        </div>

                        {unread > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-white text-[11px] font-bold tabular-nums shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
              {/* 1-on-1 Study Partners in Chats List */}
              {filteredPartners.map((partner) => {
                const msgs = chatsById[partner.id] ?? [];
                const lastMsg = msgs[msgs.length - 1];
                const unread = unreadById[partner.id] ?? 0;
                const preview = buildMessagePreview(lastMsg);

                return (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => onOpenChat(partner.id)}
                    className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-[#F5F6F6] active:bg-[#EBECEE] text-left transition-colors"
                  >
                    <div
                      style={{ backgroundColor: partner.color }}
                      className="w-[50px] h-[50px] rounded-full text-white flex items-center justify-center font-display font-bold text-[16px] shrink-0 border border-black/10"
                    >
                      {partner.initials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-display font-bold text-[15px] text-[#111B21] truncate">
                            {partner.name}
                          </span>
                          <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-[#E7F3FF] text-[#1877F2] shrink-0">
                            {partner.subject}
                          </span>
                        </div>
                        <span className="text-[11.5px] tabular-nums shrink-0 text-[#667781]">
                          {lastMsg ? formatChatTimestamp(lastMsg.timestamp) : ""}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] text-[#667781]">
                          {preview}
                        </span>
                        {unread > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-white text-[11px] font-bold tabular-nums shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Floating FAB Speed Dial + Action Button */}
          {fabMenuOpen && (
            <div className="absolute bottom-20 right-4 flex flex-col items-end gap-2 z-30">
              <button
                type="button"
                onClick={() => {
                  setFabMenuOpen(false);
                  onOpenAddPartner();
                }}
                className="px-4 py-2.5 rounded-full bg-white text-[#111B21] shadow-lg border border-black/10 text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-[#F5F6F6]"
              >
                <Users className="w-4 h-4 text-[#1877F2]" />
                Add Study Partner
              </button>
              <button
                type="button"
                onClick={() => {
                  setFabMenuOpen(false);
                  onOpenCreateGroup();
                }}
                className="px-4 py-2.5 rounded-full bg-white text-[#111B21] shadow-lg border border-black/10 text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-[#F5F6F6]"
              >
                <Users className="w-4 h-4 text-[#008069]" />
                New Study Group
              </button>
              <button
                type="button"
                onClick={() => {
                  setFabMenuOpen(false);
                  setSnapSheetOpen(true);
                }}
                className="px-4 py-2.5 rounded-full bg-white text-[#111B21] shadow-lg border border-black/10 text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-[#F5F6F6]"
              >
                <Camera className="w-4 h-4 text-[#008069]" />
                New Study Snap
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setFabMenuOpen((o) => !o)}
            aria-label="New Study Snap or Group"
            aria-expanded={fabMenuOpen}
            className="absolute bottom-4 right-4 w-14 h-14 rounded-2xl bg-[#00A884] hover:bg-[#008F72] active:scale-[0.97] text-white shadow-[0_4px_14px_rgba(0,128,105,0.38)] flex items-center justify-center transition-all z-20"
          >
            {fabMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Plus className="w-6 h-6" />
            )}
          </button>
        </div>
      )}

      {activeTab === "groups" && (
        <GroupsTab
          groups={groups}
          onOpenGroupChat={onOpenChat}
          onOpenCreateGroup={onOpenCreateGroup}
        />
      )}

      {activeTab === "updates" && (
        <UpdatesTab
          streak={streak}
          channels={statusChannels}
          flashcardCount={flashcards.length}
          starredCount={starredMessages.length}
          brainBreakState={brainBreakState}
          isPro={isPro}
          onOpenBrainBreak={onOpenBrainBreak}
          onOpenChannel={onOpenStatusChannel}
          onQuickSnap={() => setSnapSheetOpen(true)}
        />
      )}

      {activeTab === "flashcards" && (
        <FlashcardsTab
          flashcards={flashcards}
          isPro={isPro}
          remainingFreePdfExports={remainingFreePdfExports}
          onExportPdf={onExportFlashcardsPdf}
          onClearAll={onClearFlashcards}
          onGoToMakeFlashcards={() => onOpenChat("flashcards")}
        />
      )}

      {activeTab === "starred" && (
        <StarredTab
          starredMessages={starredMessages}
          groups={groups}
          isPro={isPro}
          remainingFreePdfExports={remainingFreePdfExports}
          onExportPdf={onExportSavedPdf}
          onUnstarMessage={onUnstarMessage}
          onOpenChat={onOpenChat}
        />
      )}

      {/* New Study Snap Sheet */}
      {snapSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Study Snap"
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3"
        >
          <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-[16px]">
                New Study Snap
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSnapSheetOpen(false);
                  setPendingSnapImage(null);
                }}
                aria-label="Close New Study Snap"
                className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 max-h-[75vh] overflow-y-auto study-scroll">
              {!pendingSnapImage ? (
                <div className="space-y-2.5">
                  <p className="text-[13.5px] text-[#54656F]">
                    Snap or upload a photo of your notes, then send it to an AI Tutor or Study Group:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[46px] px-3 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      Take / Choose Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLoadSampleSnap()}
                      disabled={loadingSample}
                      className="min-h-[46px] px-3 py-2.5 rounded-xl bg-[#E7F8F0] hover:bg-[#D5F2E4] text-[#008069] text-[13.5px] font-semibold"
                    >
                      {loadingSample ? "Loading..." : "Sample Biology Notes"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-2 rounded-xl bg-[#F0F2F5]">
                    <img
                      src={pendingSnapImage.dataUrl}
                      alt="Selected study snap"
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-[#111B21] truncate">
                        {pendingSnapImage.fileName}
                      </p>
                      <p className="text-[12px] text-[#008069]">
                        Pick a Tutor or Study Group:
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingSnapImage(null)}
                      aria-label="Remove selected snap"
                      className="p-1.5 text-[#54656F] hover:text-[#111B21]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {TUTORS.map((tutor) => (
                      <button
                        key={tutor.id}
                        type="button"
                        onClick={() => {
                          const img = pendingSnapImage;
                          setSnapSheetOpen(false);
                          setPendingSnapImage(null);
                          onSendQuickSnap(tutor.id, img);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-black/8 hover:bg-[#E7F8F0] flex items-center gap-3 text-left transition-colors"
                      >
                        <TutorAvatar
                          avatarUrl={tutor.avatarUrl}
                          name={tutor.name}
                          initials={tutor.initials}
                          sizeClass="w-9 h-9"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-semibold text-[13.5px] text-[#111B21] truncate">
                            {tutor.name}
                          </p>
                          <p className="text-[11.5px] text-[#667781] truncate">
                            {tutor.roleSummary}
                          </p>
                        </div>
                      </button>
                    ))}
                    {groups.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => {
                          const img = pendingSnapImage;
                          setSnapSheetOpen(false);
                          setPendingSnapImage(null);
                          onSendQuickSnap(grp.id, img);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-black/8 hover:bg-[#E7F8F0] flex items-center gap-3 text-left transition-colors"
                      >
                        <div className="w-9 h-9 rounded-full bg-[#008069] text-white flex items-center justify-center shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-semibold text-[13.5px] text-[#111B21] truncate">
                            {grp.name}
                          </p>
                          <p className="text-[11.5px] text-[#667781] truncate">
                            {grp.subject} · {grp.participants.length} members
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clear Data Confirmation Modal */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Clear all SnapStudy data"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[360px] bg-white rounded-2xl p-5 shadow-xl space-y-4">
            <h2 className="font-display font-bold text-[17px] text-[#111B21]">
              Clear all SnapStudy data?
            </h2>
            <p className="text-[13.5px] text-[#54656F] leading-relaxed">
              This resets all tutor chats, study groups, polls, starred messages, flashcards, and streak stats stored on this device.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-lg text-[13.5px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearOpen(false);
                  onClearAllData();
                }}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13.5px] font-semibold"
              >
                Clear Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
