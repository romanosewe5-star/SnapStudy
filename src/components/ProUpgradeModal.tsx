import React, { useState } from "react";
import {
  CheckCircle2,
  Crown,
  ExternalLink,
  KeyRound,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import type { ProUpgradeReason } from "../types/study";
import { PRO_PAYMENT_URL, validateProActivationCode } from "../utils/studyLogic";

interface ProUpgradeModalProps {
  open: boolean;
  reason: ProUpgradeReason;
  isPro: boolean;
  onClose: () => void;
  onActivatePro: (planLabel: string) => void;
}

type PlanId = "weekly" | "monthly";

const PLANS: Array<{
  id: PlanId;
  title: string;
  priceLabel: string;
  sublabel: string;
  badge?: string;
}> = [
  {
    id: "weekly",
    title: "Weekly Exam Pass",
    priceLabel: "KES 150 / $1.50",
    sublabel: "7 days of 20-Question Mock Exams & unlimited PDFs",
  },
  {
    id: "monthly",
    title: "Monthly Pro",
    priceLabel: "KES 400 / $3.99",
    sublabel: "30 days full exam & PDF access · Best value",
    badge: "Best Value",
  },
];

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  open,
  reason,
  isPro,
  onClose,
  onActivatePro,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("monthly");
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  if (!open) return null;

  const currentPlan = PLANS.find((p) => p.id === selectedPlan) ?? PLANS[1];
  const paymentHref = `${PRO_PAYMENT_URL}?plan=${selectedPlan}`;

  const subtitleByReason: Record<ProUpgradeReason, string> = {
    mock_exam:
      "Full 20-Question Mock Exams & Marking Schemes are a SnapStudy Pro feature.",
    pdf_limit:
      "You've used your 1 free sample PDF download! Upgrade to Pro for unlimited offline PDFs.",
    manual:
      "Unlock 20-Question Mock Exams & Marking Schemes plus unlimited offline PDF downloads.",
  };

  const handleActivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) {
      setCodeError("Enter your activation code to unlock Pro.");
      return;
    }
    if (!validateProActivationCode(codeInput)) {
      setCodeError("Invalid activation code. Please check and try again.");
      return;
    }
    setCodeError(null);
    setCodeInput("");
    onActivatePro(`${currentPlan.title} — ${currentPlan.priceLabel}`);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upgrade to SnapStudy Pro"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
      >
        {/* Mobile bottom-sheet drag handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-[#008069]">
          <span
            className="w-10 h-1 rounded-full bg-white/35"
            aria-hidden="true"
          />
        </div>

        {/* Header */}
        <div className="px-4 pt-2.5 pb-3.5 bg-[#008069] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-[#FDE047]" />
            </div>
            <div>
              <h2 className="font-display font-bold text-[17px] leading-tight">
                Upgrade to SnapStudy Pro 👑
              </h2>
              <p className="text-[12px] text-white/85 mt-0.5 leading-snug">
                {isPro
                  ? "Your SnapStudy Pro plan is active!"
                  : subtitleByReason[reason]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pro upgrade modal"
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 overflow-y-auto study-scroll">
          {isPro ? (
            <div className="rounded-2xl bg-[#E7F8F0] border border-[#008069]/20 p-4 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#008069] text-white flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <p className="font-display font-bold text-[16px] text-[#111B21]">
                SnapStudy Pro Unlocked 👑
              </p>
              <p className="text-[13px] text-[#54656F]">
                You have full access to 20-Question Mock Exams &amp; Marking Schemes plus unlimited offline PDF downloads.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 w-full min-h-[44px] rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[14px] font-bold"
              >
                Continue Studying
              </button>
            </div>
          ) : (
            <>
              {/* Benefits */}
              <div className="rounded-2xl bg-[#F0F2F5] p-3.5 space-y-2">
                <p className="text-[12px] font-bold uppercase tracking-wide text-[#008069]">
                  What You Unlock with Pro
                </p>
                <ul className="space-y-2 text-[13.5px] text-[#111B21]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#008069] shrink-0 mt-0.5" />
                    <span>
                      <strong>20-Question Mock Exams &amp; Marking Schemes</strong> with step-by-step explanations
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#008069] shrink-0 mt-0.5" />
                    <span>
                      <strong>Unlimited offline PDF downloads</strong> (after your 1st free sample PDF)
                    </span>
                  </li>
                </ul>
                <p className="text-[11.5px] text-[#54656F] pt-1 border-t border-black/8">
                  AI Tutor chat, note scanning, quizzes, flashcards, Study Partners, Groups, Saved guides &amp; Brain Break are <strong>100% Free Forever</strong>.
                </p>
              </div>

              {/* Pricing Options */}
              <div className="space-y-2">
                <p className="text-[12px] font-bold uppercase tracking-wide text-[#54656F]">
                  Choose Your Plan
                </p>
                <div className="space-y-2">
                  {PLANS.map((plan) => {
                    const active = selectedPlan === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlan(plan.id)}
                        aria-pressed={active}
                        className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                          active
                            ? "border-[#008069] bg-[#E7F8F0]/70 ring-1 ring-[#008069]"
                            : "border-black/10 bg-white hover:bg-[#F9FAFB]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-[14.5px] text-[#111B21]">
                              {plan.title}
                            </span>
                            {plan.badge && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#008069] text-white">
                                {plan.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-[#54656F] mt-0.5">
                            {plan.sublabel}
                          </p>
                        </div>

                        <span className="shrink-0 font-display font-bold text-[13.5px] text-[#008069] tabular-nums whitespace-nowrap">
                          {plan.priceLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* M-PESA / Card Payment Link */}
              <div className="space-y-1.5">
                <a
                  href={paymentHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-display font-bold text-[14.5px] inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Unlock with M-PESA / Card</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-90 shrink-0" />
                </a>
                <p className="text-[11.5px] text-center text-[#667781]">
                  Selected: <strong className="text-[#111B21]">{currentPlan.title} — {currentPlan.priceLabel}</strong>
                </p>
              </div>

              {/* Activation Code Section */}
              <form
                onSubmit={handleActivateSubmit}
                className="pt-3 border-t border-black/8 space-y-2"
              >
                <label
                  htmlFor="pro-activation-code"
                  className="flex items-center gap-1.5 text-[13px] font-semibold text-[#111B21]"
                >
                  <KeyRound className="w-4 h-4 text-[#008069]" />
                  Have an Activation Code?
                </label>

                <div className="flex items-center gap-2">
                  <input
                    id="pro-activation-code"
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value);
                      if (codeError) setCodeError(null);
                    }}
                    placeholder="Enter activation code"
                    aria-label="Activation code"
                    className="flex-1 min-h-[44px] rounded-xl border border-black/15 px-3 py-2 text-[14px] text-[#111B21] uppercase placeholder:normal-case placeholder:text-[#667781] focus:outline-none focus:border-[#008069]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[13.5px] font-bold shrink-0 transition-colors"
                  >
                    Activate
                  </button>
                </div>

                {codeError && (
                  <p className="text-[12px] font-medium text-[#DC2626]" role="alert">
                    {codeError}
                  </p>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
