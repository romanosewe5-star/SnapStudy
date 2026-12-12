import React, { useEffect, useState } from "react";
import {
  CalendarClock,
  Check,
  Copy,
  MessageCircle,
  Plus,
  Share2,
  Users,
} from "lucide-react";
import type { ChatId, StudyGroup } from "../types/study";
import {
  buildRoomJoinUrl,
  buildWhatsAppInviteUrl,
  formatScheduledDateTime,
  formatSessionCountdown,
} from "../utils/studyLogic";

interface GroupsTabProps {
  groups: StudyGroup[];
  onOpenGroupChat: (chatId: ChatId) => void;
  onOpenCreateGroup: () => void;
}

export const GroupsTab: React.FC<GroupsTabProps> = ({
  groups,
  onOpenGroupChat,
  onOpenCreateGroup,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [copiedGroupId, setCopiedGroupId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://snapstudy.app";

  const handleCopyInviteLink = async (group: StudyGroup) => {
    const joinUrl = buildRoomJoinUrl(group, origin);
    try {
      await navigator.clipboard.writeText(joinUrl);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = joinUrl;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedGroupId(group.id);
    window.setTimeout(
      () => setCopiedGroupId((prev) => (prev === group.id ? null : prev)),
      2200
    );
  };

  return (
    <div className="flex-1 bg-[#F0F2F5] overflow-y-auto study-scroll p-3 space-y-3">
      {/* Top Action Card */}
      <div className="bg-white rounded-2xl p-3.5 border border-black/6 shadow-2xs flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-[15.5px] text-[#111B21]">
            Online Study Groups
          </h2>
          <p className="text-[12.5px] text-[#54656F]">
            Schedule live sessions, share quizzes &amp; revise together
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateGroup}
          className="shrink-0 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Group
        </button>
      </div>

      {/* Group Cards */}
      {groups.length === 0 ? (
        <div className="bg-white rounded-2xl p-6 text-center border border-black/6 space-y-3">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#E7F8F0] text-[#008069] flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-[16px] text-[#111B21]">
            No study groups yet
          </p>
          <p className="text-[13.5px] text-[#54656F]">
            Create your first group to schedule a revision session and invite friends on WhatsApp.
          </p>
          <button
            type="button"
            onClick={onOpenCreateGroup}
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#008069] text-white text-[13.5px] font-semibold"
          >
            Create Study Group
          </button>
        </div>
      ) : (
        <div className="space-y-3" data-testid="study-groups-list">
          {groups.map((group) => {
            const countdown = formatSessionCountdown(group.scheduledAt, now);
            const waUrl = buildWhatsAppInviteUrl(group, origin);
            const isCopied = copiedGroupId === group.id;

            const badgeStyles =
              countdown.status === "live"
                ? "bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]"
                : countdown.status === "soon"
                  ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
                  : countdown.status === "past"
                    ? "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]"
                    : "bg-[#E7F3FF] text-[#1877F2] border-[#BFDBFE]";

            return (
              <article
                key={group.id}
                className="bg-white rounded-2xl border border-black/6 shadow-2xs overflow-hidden"
              >
                <div className="p-3.5 space-y-3">
                  {/* Top Row: Title, Subject, Countdown Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#008069] text-white flex items-center justify-center font-display font-bold text-[15px] shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-[15.5px] text-[#111B21] truncate">
                          {group.name}
                        </h3>
                        <p className="text-[12.5px] text-[#008069] font-semibold truncate">
                          {group.subject}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full border text-[11px] font-bold tabular-nums whitespace-nowrap ${badgeStyles}`}
                    >
                      {countdown.label}
                    </span>
                  </div>

                  {/* Schedule + Participants */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5 text-[12px] text-[#54656F] tabular-nums">
                      <CalendarClock className="w-3.5 h-3.5 text-[#008069] shrink-0" />
                      <span>{formatScheduledDateTime(group.scheduledAt)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {group.participants.slice(0, 4).map((p, idx) =>
                          p.avatarUrl ? (
                            <img
                              key={p.id}
                              src={p.avatarUrl}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              style={{ zIndex: 10 - idx }}
                              className="relative w-6 h-6 rounded-full object-cover ring-2 ring-white"
                            />
                          ) : (
                            <span
                              key={p.id}
                              style={{ backgroundColor: p.color, zIndex: 10 - idx }}
                              className="relative w-6 h-6 rounded-full ring-2 ring-white text-[9px] font-bold text-white flex items-center justify-center"
                            >
                              {p.initials}
                            </span>
                          )
                        )}
                      </div>
                      <span className="text-[11.5px] text-[#667781] font-medium tabular-nums">
                        {group.participants.length} members
                      </span>
                    </div>
                  </div>

                  {/* Actions: Invite on WhatsApp + Copy Link + Open Chat */}
                  <div className="pt-1 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap"
                      >
                        <Share2 className="w-4 h-4 shrink-0" />
                        Invite Friends on WhatsApp
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleCopyInviteLink(group)}
                        aria-label={`Copy invite link for ${group.name}`}
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#111B21] text-[12px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#008069]" />
                            <span className="text-[#008069]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenGroupChat(group.id)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#E7F8F0] hover:bg-[#D5F2E4] text-[#008069] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Open Study Group Chat
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
