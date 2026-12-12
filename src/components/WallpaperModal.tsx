import React from "react";
import { Check, X } from "lucide-react";
import type { WallpaperId } from "../types/study";
import { WALLPAPERS } from "../utils/studyLogic";

interface WallpaperModalProps {
  open: boolean;
  currentWallpaper: WallpaperId;
  onSelect: (id: WallpaperId) => void;
  onClose: () => void;
}

export const WallpaperModal: React.FC<WallpaperModalProps> = ({
  open,
  currentWallpaper,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Change chat wallpaper"
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-black/8 flex items-center justify-between">
          <h2 className="font-display font-bold text-[16px] text-[#111B21]">
            Chat Wallpaper
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wallpaper picker"
            className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center text-[#54656F]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 grid grid-cols-3 gap-3">
          {WALLPAPERS.map((wp) => {
            const selected = currentWallpaper === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  onSelect(wp.id);
                  onClose();
                }}
                aria-pressed={selected}
                className={`flex flex-col items-center gap-2 p-2 rounded-xl border-2 transition-all ${
                  selected
                    ? "border-[#008069] bg-[#E7F8F0]/50"
                    : "border-black/10 hover:border-[#008069]/40"
                }`}
              >
                <div
                  className={`w-full h-24 rounded-lg border border-black/10 relative ${wp.className}`}
                >
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#008069] text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <span className="text-[12.5px] font-semibold text-[#111B21]">
                  {wp.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
