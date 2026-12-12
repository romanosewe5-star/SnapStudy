import React from "react";

interface FormattedStudyTextProps {
  text: string;
  className?: string;
}

function renderInlineBold(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#111B21]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-black/5 font-mono text-[13px] text-[#005C4B]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const FormattedStudyText: React.FC<FormattedStudyTextProps> = ({
  text,
  className = "",
}) => {
  const lines = text.split(/\r?\n/);

  return (
    <div className={`space-y-1.5 text-[14.5px] leading-[1.48] text-[#111B21] ${className}`}>
      {lines.map((rawLine, index) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={index} className="h-1" aria-hidden="true" />;
        }

        // Heading lines (e.g. ### Title or ## Title)
        if (/^#{1,3}\s+/.test(trimmed)) {
          const headingText = trimmed.replace(/^#{1,3}\s+/, "");
          return (
            <p
              key={index}
              className="font-display font-semibold text-[15px] text-[#008069] pt-1"
            >
              {renderInlineBold(headingText)}
            </p>
          );
        }

        // Q: and A: flashcard lines
        if (/^(?:\*{1,2})?Q(?:\*{1,2})?\s*:/i.test(trimmed)) {
          const rest = trimmed.replace(/^(?:\*{1,2})?Q(?:\*{1,2})?\s*:\s*/i, "");
          return (
            <p key={index} className="pt-1 font-medium text-[#111B21]">
              <span className="inline-block mr-1.5 font-display font-bold text-[#008069]">
                Q:
              </span>
              {renderInlineBold(rest)}
            </p>
          );
        }

        if (/^(?:\*{1,2})?A(?:\*{1,2})?\s*:/i.test(trimmed)) {
          const rest = trimmed.replace(/^(?:\*{1,2})?A(?:\*{1,2})?\s*:\s*/i, "");
          return (
            <p key={index} className="pb-1 text-[#3B4A54]">
              <span className="inline-block mr-1.5 font-display font-bold text-[#1877F2]">
                A:
              </span>
              {renderInlineBold(rest)}
            </p>
          );
        }

        // Bullet points
        if (/^[-*•]\s+/.test(trimmed)) {
          const bulletText = trimmed.replace(/^[-*•]\s+/, "");
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#008069]"
                aria-hidden="true"
              />
              <p className="flex-1">{renderInlineBold(bulletText)}</p>
            </div>
          );
        }

        // Numbered list items
        const numMatch = trimmed.match(/^(\d+[.)])\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-0.5">
              <span className="font-semibold text-[#008069] tabular-nums shrink-0">
                {numMatch[1]}
              </span>
              <p className="flex-1">{renderInlineBold(numMatch[2])}</p>
            </div>
          );
        }

        return <p key={index}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
};
