import React, { useEffect, useState } from "react";
import { Clock, Flame, Gamepad2, Layers, Plus, Sparkles, Star } from "lucide-react";
import type { BrainBreakState, StatusChannel, StudyStreak } from "../types/study";
import { formatCountdownMmSs, getBrainBreakStatus } from "../utils/brainBreakLogic";

interface UpdatesTabProps {
  streak: StudyStreak;
  channels: StatusChannel[];
  flashcardCount: number;
  starredCount: number;
  brainBreakState: BrainBreakState;
  isPro: boolean;
  onOpenBrainBreak: () => void;
  onOpenChannel: (index: number) => void;
  onQuickSnap: () => void;
}

export const UpdatesTab: React.FC<UpdatesTabProps> = ({
  streak,
  channels,
  flashcardCount,
  starredCount,
  brainBreakState,
  isPro,
  onOpenBrainBreak,
  onOpenChannel,
  onQuickSnap,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const bbStatus = getBrainBreakStatus(brainBreakState, isPro, now);

  return (
    <div className="flex-1 bg-white overflow-y-auto study-scroll">
      {/* Brain Break Pomodoro Card at top of Updates tab */}
      <div className="px-4 pt-3.5 pb-1">
        <div
          data-testid="updates-brain-break-card"
          className="rounded-2xl border border-[#008069]/20 bg-gradient-to-r from-[#E7F8F0] to-[#F0FDF4] p-3.5 flex items-center justify-between gap-3 shadow-2xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#008069] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display font-bold text-[15px] text-[#111B21]">
                  Brain Break 🎮
                </h2>
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white text-[#008069] border border-[#008069]/15 tabular-nums">
                  {bbStatus.mode === "active"
                    ? `${formatCountdownMmSs(bbStatus.breakRemainingSec)} left`
                    : bbStatus.mode === "cooldown"
                      ? `Cooldown ${formatCountdownMmSs(bbStatus.cooldownRemainingSec)}`
                      : "3:00 Ready"}
                </span>
              </div>
              <p className="text-[12px] text-[#54656F] mt-0.5 leading-snug">
                {bbStatus.mode === "cooldown"
                  ? "25-min study lock active — stay focused!"
                  : "60s Concept Blitz & Term Unscramble · 3-min hard timer (Free)"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenBrainBreak}
            className="shrink-0 min-h-[38px] px-3 py-2 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            {bbStatus.mode === "cooldown" ? (
              <>
                <Clock className="w-3.5 h-3.5" />
                <span>Status</span>
              </>
            ) : (
              <span>Play 3m</span>
            )}
          </button>
        </div>
      </div>

      {/* Status Section Header */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <h2 className="font-display font-bold text-[17px] text-[#111B21]">
          Status &amp; Study Streaks
        </h2>
        <button
          type="button"
          onClick={onQuickSnap}
          className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#008069] hover:underline"
        >
          <Plus className="w-4 h-4" />
          Add scan
        </button>
      </div>

      {/* Horizontal Circular Status Rings */}
      <div
        className="px-4 py-2 flex items-start gap-4 overflow-x-auto no-scrollbar border-b border-black/6 pb-4"
        data-testid="status-rings-row"
      >
        {channels.map((channel, index) => {
          const isGreen = channel.ringColor === "green";
          return (
            <button
              key={channel.id}
              type="button"
              onClick={() => onOpenChannel(index)}
              aria-label={`Open ${channel.title} status story`}
              className="flex flex-col items-center gap-1.5 w-[82px] shrink-0 group focus-visible:outline-none"
            >
              <div
                className={`relative p-[3px] rounded-full ${
                  isGreen
                    ? "bg-gradient-to-tr from-[#008069] via-[#25D366] to-[#34B7F1]"
                    : "bg-[#CBD5E1]"
                } group-hover:scale-[1.03] transition-transform`}
              >
                <div className="p-[2px] bg-white rounded-full">
                  <img
                    src={channel.avatarUrl}
                    alt={channel.title}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover bg-[#DFE5E7]"
                  />
                </div>
                {channel.badgeText && (
                  <span className="absolute -bottom-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-[#008069] text-white text-[10px] font-bold border-2 border-white tabular-nums">
                    {channel.badgeText}
                  </span>
                )}
              </div>
              <span className="text-[12px] font-medium text-[#111B21] text-center leading-tight line-clamp-2">
                {channel.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tap-to-view Status Rows */}
      <div className="px-4 pt-3 pb-1">
        <p className="text-[12.5px] font-semibold text-[#667781] uppercase tracking-wide">
          Recent Updates
        </p>
      </div>

      <div className="divide-y divide-black/6">
        {channels.map((channel, index) => (
          <button
            key={channel.id}
            type="button"
            onClick={() => onOpenChannel(index)}
            className="w-full px-4 py-3 flex items-center gap-3.5 hover:bg-[#F5F6F6] active:bg-[#EBECEE] text-left transition-colors"
          >
            <div
              className={`p-[2.5px] rounded-full shrink-0 ${
                channel.ringColor === "green" ? "bg-[#25D366]" : "bg-[#CBD5E1]"
              }`}
            >
              <div className="p-[2px] bg-white rounded-full">
                <img
                  src={channel.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover"
                />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display font-semibold text-[15px] text-[#111B21] truncate">
                {channel.title}
              </p>
              <p className="text-[13px] text-[#667781] truncate">
                {channel.subtitle}
              </p>
            </div>
            <span className="text-[12px] font-semibold text-[#008069] shrink-0">
              View
            </span>
          </button>
        ))}
      </div>

      {/* Study Activity Summary */}
      <div className="p-4 mt-2 bg-[#F0F2F5] border-t border-black/6 space-y-3">
        <p className="font-display font-semibold text-[14px] text-[#111B21]">
          Study Progress Snapshot
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white rounded-xl p-3 border border-black/6">
            <div className="flex items-center gap-1.5 text-[12px] text-[#667781] font-medium">
              <Flame className="w-4 h-4 text-[#D97706]" />
              <span>Daily Streak</span>
            </div>
            <p className="mt-1 font-display font-bold text-[20px] text-[#111B21] tabular-nums">
              {streak.currentStreak} day{streak.currentStreak === 1 ? "" : "s"}
            </p>
            <p className="text-[11.5px] text-[#008069] font-medium tabular-nums">
              {streak.todayScans} scans today
            </p>
          </div>

          <div className="bg-white rounded-xl p-3 border border-black/6">
            <div className="flex items-center gap-1.5 text-[12px] text-[#667781] font-medium">
              <Sparkles className="w-4 h-4 text-[#008069]" />
              <span>Total Questions</span>
            </div>
            <p className="mt-1 font-display font-bold text-[20px] text-[#111B21] tabular-nums">
              {streak.totalScans}
            </p>
            <p className="text-[11.5px] text-[#667781]">All-time across tutors</p>
          </div>

          <div className="bg-white rounded-xl p-3 border border-black/6">
            <div className="flex items-center gap-1.5 text-[12px] text-[#667781] font-medium">
              <Layers className="w-4 h-4 text-[#1877F2]" />
              <span>Flashcards</span>
            </div>
            <p className="mt-1 font-display font-bold text-[20px] text-[#111B21] tabular-nums">
              {flashcardCount}
            </p>
          </div>

          <div className="bg-white rounded-xl p-3 border border-black/6">
            <div className="flex items-center gap-1.5 text-[12px] text-[#667781] font-medium">
              <Star className="w-4 h-4 text-[#EAB308]" />
              <span>Saved Guides</span>
            </div>
            <p className="mt-1 font-display font-bold text-[20px] text-[#111B21] tabular-nums">
              {starredCount}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
