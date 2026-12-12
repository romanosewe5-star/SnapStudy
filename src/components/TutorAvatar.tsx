import React, { useState } from "react";

interface TutorAvatarProps {
  avatarUrl: string;
  name: string;
  initials: string;
  accentColor?: string;
  sizeClass?: string;
  showOnlineDot?: boolean;
  ringBgClass?: string;
}

export const TutorAvatar: React.FC<TutorAvatarProps> = ({
  avatarUrl,
  name,
  initials,
  accentColor = "#008069",
  sizeClass = "w-12 h-12",
  showOnlineDot = false,
  ringBgClass = "ring-white",
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      {!failed ? (
        <img
          src={avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`${sizeClass} rounded-full object-cover border border-black/10 bg-[#DFE5E7]`}
        />
      ) : (
        <div
          aria-label={name}
          style={{ backgroundColor: accentColor }}
          className={`${sizeClass} rounded-full flex items-center justify-center font-display font-bold text-white text-sm border border-black/10`}
        >
          {initials}
        </div>
      )}
      {showOnlineDot && (
        <span
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#25D366] ring-2 ${ringBgClass}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
