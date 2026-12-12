import React, { useState } from "react";
import { Bookmark, Check, Copy, FileDown, Star, StarOff } from "lucide-react";
import type { ChatId, ChatMessage, StudyGroup } from "../types/study";
import {
  formatSavedDateTime,
  getTutorById,
  isTutorId,
} from "../utils/studyLogic";
import { FormattedStudyText } from "./FormattedStudyText";

interface StarredTabProps {
  starredMessages: ChatMessage[];
  groups: StudyGroup[];
  isPro: boolean;
  remainingFreePdfExports: number;
  onExportPdf: () => void;
  onUnstarMessage: (chatId: ChatId, messageId: string) => void;
  onOpenChat: (chatId: ChatId) => void;
}

export const StarredTab: React.FC<StarredTabProps> = ({
  starredMessages,
  groups,
  isPro,
  remainingFreePdfExports,
  onExportPdf,
  onUnstarMessage,
  onOpenChat,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resolveChatTitle = (chatId: ChatId): string => {
    if (isTutorId(chatId)) {
      return getTutorById(chatId).shortLabel;
    }
    return groups.find((g) => g.id === chatId)?.name ?? "Study Chat";
  };

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = msg.text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(msg.id);
    window.setTimeout(
      () => setCopiedId((prev) => (prev === msg.id ? null : prev)),
      2000
    );
  };

  if (starredMessages.length === 0) {
    return (
      <div className="flex-1 wallpaper-beige flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-white text-[#008069] shadow-xs flex items-center justify-center mb-4">
          <Bookmark className="w-8 h-8" />
        </div>
        <h2 className="font-display font-bold text-[18px] text-[#111B21]">
          No saved study guides
        </h2>
        <p className="mt-1.5 text-[14px] text-[#54656F] max-w-[300px] leading-relaxed">
          Tap the chevron (<strong className="text-[#111B21]">▾</strong>) on any tutor or group message and choose{" "}
          <strong className="text-[#111B21]">Save / Star Guide</strong> to bookmark it here for free.
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex-1 wallpaper-beige overflow-y-auto study-scroll p-3 space-y-3"
      data-testid="starred-messages-list"
    >
      <div className="bg-white/95 rounded-xl px-3 py-2 border border-black/8 flex items-center justify-between gap-2 shadow-2xs">
        <span className="text-[12.5px] font-bold text-[#111B21]">
          {starredMessages.length} Saved Study Guide
          {starredMessages.length === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          onClick={onExportPdf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#008069] hover:bg-[#006D5B] text-white text-[12px] font-bold transition-colors"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>Export PDF</span>
          {!isPro && (
            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-white/20">
              {remainingFreePdfExports > 0 ? "1 Free" : "PRO 👑"}
            </span>
          )}
        </button>
      </div>

      {starredMessages.map((msg) => {
        const chatTitle = resolveChatTitle(msg.chatId);
        const isCopied = copiedId === msg.id;
        const senderLabel =
          msg.sender === "student" ? "You" : msg.senderLabel || chatTitle;

        return (
          <div key={msg.id} className="space-y-1">
            <div className="flex items-center justify-between px-1 text-[12px] text-[#54656F]">
              <button
                type="button"
                onClick={() => onOpenChat(msg.chatId)}
                className="font-semibold text-[#008069] hover:underline truncate"
              >
                {senderLabel} · {chatTitle}
              </button>
              <span className="tabular-nums shrink-0">
                {formatSavedDateTime(msg.timestamp)}
              </span>
            </div>

            <div className="bg-white rounded-2xl rounded-tl-xs px-3.5 pt-2.5 pb-2 shadow-[0_1px_1.5px_rgba(11,20,26,0.14)] border border-black/5">
              {msg.quotedMessage && (
                <div className="mb-2 pl-2.5 py-1 bg-[#F0F2F5] rounded-lg border-l-4 border-[#008069] text-[12.5px]">
                  <p className="font-semibold text-[#008069]">
                    {msg.quotedMessage.senderName}
                  </p>
                  <p className="text-[#54656F] line-clamp-2">
                    {msg.quotedMessage.snippet}
                  </p>
                </div>
              )}

              {msg.imageDataUrl && (
                <img
                  src={msg.imageDataUrl}
                  alt="Saved study photo"
                  className="w-full max-h-44 object-cover rounded-xl mb-2 border border-black/6"
                />
              )}

              <FormattedStudyText text={msg.text} />

              <div className="mt-2 pt-1.5 border-t border-black/6 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy(msg)}
                    aria-label={`Copy saved message from ${senderLabel}`}
                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-full bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#3B4A54] text-[12px] font-semibold transition-colors"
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

                  <button
                    type="button"
                    onClick={() => onUnstarMessage(msg.chatId, msg.id)}
                    aria-label={`Remove saved guide from ${senderLabel}`}
                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-full bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#B45309] text-[12px] font-semibold transition-colors"
                  >
                    <StarOff className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <span className="inline-flex items-center gap-1 text-[11px] text-[#667781]">
                  <Star className="w-3 h-3 fill-[#EAB308] text-[#EAB308]" />
                  Saved
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

