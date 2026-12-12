import React from "react";
import { BadgeCheck, Crown, GraduationCap, Heart, X } from "lucide-react";

interface AboutModalProps {
  open: boolean;
  isPro: boolean;
  planLabel?: string;
  onClose: () => void;
  onOpenUpgrade: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  open,
  isPro,
  planLabel,
  onClose,
  onOpenUpgrade,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="About SnapStudy"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] bg-white rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
          <h2 className="font-display font-bold text-[16px]">
            About SnapStudy
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About SnapStudy"
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#E7F8F0] text-[#008069] flex items-center justify-center shadow-xs">
            <GraduationCap className="w-9 h-9" />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5">
              <h3 className="font-display font-bold text-[20px] text-[#111B21]">
                SnapStudy
              </h3>
              <BadgeCheck className="w-5 h-5 text-[#25D366] fill-[#25D366] stroke-white" />
            </div>
            <p className="text-[13.5px] font-bold text-[#008069] inline-flex items-center justify-center gap-1.5 w-full">
              <Heart className="w-3.5 h-3.5 fill-[#008069]" />
              <span>Built by ROMANO</span>
            </p>
          </div>

          <p className="text-[13.5px] text-[#54656F] leading-relaxed">
            Your everyday messaging study companion for scanning handwritten notes, practicing with AI quiz challenges, flipping flashcards, and revising in live Study Groups.
          </p>

          <div className="rounded-xl bg-[#F0F2F5] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px]">
            <span className="text-[#54656F] font-medium shrink-0 whitespace-nowrap">
              Current Plan
            </span>
            {isPro ? (
              <span className="font-bold text-[#008069] inline-flex items-center gap-1 whitespace-nowrap">
                <Crown className="w-4 h-4 text-[#EAB308]" />
                {planLabel ? `PRO (${planLabel.split("—")[0].trim()})` : "SnapStudy Pro 👑"}
              </span>
            ) : (
              <span className="font-semibold text-[#111B21] text-right">
                Free Forever · 1 Free PDF
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            {!isPro && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUpgrade();
                }}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Crown className="w-4 h-4 text-[#FDE047]" />
                Upgrade to Pro
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`${
                isPro ? "w-full" : "px-4"
              } min-h-[44px] py-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#111B21] text-[13.5px] font-semibold transition-colors`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
