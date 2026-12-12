import React from "react";
import { BarChart3, Check } from "lucide-react";
import type { StudyPoll } from "../types/study";

interface GroupPollCardProps {
  poll: StudyPoll;
  onVote: (optionId: string) => void;
}

export const GroupPollCard: React.FC<GroupPollCardProps> = ({
  poll,
  onVote,
}) => {
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);

  return (
    <div className="min-w-[240px] max-w-[300px] space-y-2.5 pr-4">
      <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#008069] uppercase tracking-wide">
        <BarChart3 className="w-3.5 h-3.5" />
        <span>Study Poll</span>
      </div>

      <p className="font-display font-bold text-[15px] leading-snug text-[#111B21]">
        {poll.question}
      </p>

      <div className="space-y-2">
        {poll.options.map((opt) => {
          const pct =
            totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
          const isSelected = Boolean(opt.votedByMe);

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVote(opt.id)}
              aria-pressed={isSelected}
              className={`w-full text-left rounded-xl p-2 border transition-colors ${
                isSelected
                  ? "border-[#008069] bg-[#E7F8F0]/55"
                  : "border-black/10 bg-[#F8FAFC] hover:bg-[#F0F2F5]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center border shrink-0 ${
                      isSelected
                        ? "bg-[#008069] border-[#008069] text-white"
                        : "border-[#8696A0] bg-white"
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span className="font-medium text-[#111B21] truncate">
                    {opt.label}
                  </span>
                </div>
                <span className="text-[12px] font-bold text-[#54656F] tabular-nums shrink-0">
                  {opt.votes}
                </span>
              </div>

              <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/8 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isSelected ? "bg-[#008069]" : "bg-[#8696A0]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-[#667781] tabular-nums">
        {totalVotes} vote{totalVotes === 1 ? "" : "s"} · Tap an option to vote
      </p>
    </div>
  );
};
