import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { StatusChannel } from "../types/study";

interface StatusViewerModalProps {
  channels: StatusChannel[];
  initialChannelIndex: number | null;
  onClose: () => void;
}

const SLIDE_DURATION_MS = 5500;

export const StatusViewerModal: React.FC<StatusViewerModalProps> = ({
  channels,
  initialChannelIndex,
  onClose,
}) => {
  const [channelIdx, setChannelIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (initialChannelIndex !== null) {
      setChannelIdx(initialChannelIndex);
      setSlideIdx(0);
      setProgress(0);
      setIsPaused(false);
    }
  }, [initialChannelIndex]);

  const channel =
    initialChannelIndex !== null ? channels[channelIdx] ?? channels[0] : null;
  const slide = channel?.slides[slideIdx] ?? null;

  const goNext = () => {
    if (!channel) return;
    if (slideIdx < channel.slides.length - 1) {
      setSlideIdx((s) => s + 1);
      setProgress(0);
    } else if (channelIdx < channels.length - 1) {
      setChannelIdx((c) => c + 1);
      setSlideIdx(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (!channel) return;
    if (slideIdx > 0) {
      setSlideIdx((s) => s - 1);
      setProgress(0);
    } else if (channelIdx > 0) {
      const prevChan = channels[channelIdx - 1];
      setChannelIdx((c) => c - 1);
      setSlideIdx(Math.max(0, prevChan.slides.length - 1));
      setProgress(0);
    }
  };

  useEffect(() => {
    if (initialChannelIndex === null || isPaused || !slide) return;
    const stepMs = 80;
    const increment = (stepMs / SLIDE_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          goNext();
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  });

  if (initialChannelIndex === null || !channel || !slide) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Status viewer: ${channel.title}`}
      className="fixed inset-0 z-50 bg-black flex justify-center items-center"
    >
      <div
        className={`relative w-full max-w-[480px] h-[100dvh] bg-gradient-to-br ${slide.bgGradient} text-white flex flex-col justify-between p-4 select-none`}
      >
        {/* Top Progress Bars & Header */}
        <div className="space-y-3 z-20">
          <div className="flex items-center gap-1.5">
            {channel.slides.map((s, idx) => {
              const barWidth =
                idx < slideIdx ? 100 : idx === slideIdx ? progress : 0;
              return (
                <div
                  key={s.id}
                  className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden"
                >
                  <div
                    className="h-full bg-white rounded-full transition-[width] duration-75 linear"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {channel.avatarUrl && (
                <img
                  src={channel.avatarUrl}
                  alt={channel.title}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border-2 border-white/80 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="font-display font-bold text-[15px] leading-tight truncate">
                  {channel.title}
                </p>
                <p className="text-[12px] text-white/80 truncate">
                  {slide.timestampLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close status viewer"
              className="w-10 h-10 rounded-full bg-black/25 hover:bg-black/40 flex items-center justify-center text-white shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Center Story Content */}
        <div
          onMouseDown={() => setIsPaused(true)}
          onMouseUp={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          className="my-auto px-3 py-6 text-center space-y-4 z-10"
        >
          <h2 className="font-display font-bold text-[24px] leading-snug text-balance">
            {slide.title}
          </h2>
          <p className="text-[16px] leading-relaxed text-white/95 max-w-[360px] mx-auto">
            {slide.body}
          </p>
          {slide.highlight && (
            <div className="inline-block bg-black/25 backdrop-blur-xs border border-white/20 rounded-xl px-4 py-2.5 text-[13.5px] font-semibold text-white">
              {slide.highlight}
            </div>
          )}
        </div>

        {/* Tap Left / Right Navigation Controls */}
        <div className="flex items-center justify-between gap-3 z-20 pb-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous status slide"
            className="min-h-[44px] px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-[13px] font-semibold flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            Prev
          </button>

          <span className="text-[12px] text-white/75 tabular-nums">
            {slideIdx + 1} / {channel.slides.length}
          </span>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next status slide"
            className="min-h-[44px] px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white text-[13px] font-semibold flex items-center gap-1"
          >
            {slideIdx === channel.slides.length - 1 &&
            channelIdx === channels.length - 1
              ? "Done"
              : "Next"}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
