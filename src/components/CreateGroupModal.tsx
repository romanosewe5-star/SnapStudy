import React, { useEffect, useState } from "react";
import { CalendarClock, Users, X } from "lucide-react";

interface CreateGroupModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    subject: string;
    scheduledAt: number;
  }) => void;
}

function toLocalDateTimeInputValue(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  open,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [dateTimeValue, setDateTimeValue] = useState(() =>
    toLocalDateTimeInputValue(Date.now() + 45 * 60 * 1000)
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDateTimeValue(toLocalDateTimeInputValue(Date.now() + 45 * 60 * 1000));
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSubject = subject.trim() || "General Studies";
    if (!cleanName) {
      setError("Please enter a group name.");
      return;
    }

    const parsedTime = new Date(dateTimeValue).getTime();
    const scheduledAt = Number.isNaN(parsedTime)
      ? Date.now() + 45 * 60 * 1000
      : parsedTime;

    onCreate({
      name: cleanName,
      subject: cleanSubject,
      scheduledAt,
    });
    setName("");
    setSubject("");
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create new study group"
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            <h2 className="font-display font-bold text-[16px]">
              New Study Group
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new study group modal"
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          {error && (
            <p className="text-[12.5px] font-medium text-[#DC2626] bg-[#FFF5F5] border border-[#FECACA] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="space-y-1">
            <label
              htmlFor="group-name-input"
              className="block text-[12.5px] font-semibold text-[#3B4A54]"
            >
              Group Name
            </label>
            <input
              id="group-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Biology Revision Squad"
              className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[14px] text-[#111B21] focus:outline-none focus:border-[#008069]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="group-subject-input"
              className="block text-[12.5px] font-semibold text-[#3B4A54]"
            >
              Subject
            </label>
            <input
              id="group-subject-input"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Biology, Calculus, History"
              className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[14px] text-[#111B21] focus:outline-none focus:border-[#008069]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="group-schedule-input"
              className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#3B4A54]"
            >
              <CalendarClock className="w-3.5 h-3.5 text-[#008069]" />
              Scheduled Session Date &amp; Time
            </label>
            <input
              id="group-schedule-input"
              type="datetime-local"
              value={dateTimeValue}
              onChange={(e) => setDateTimeValue(e.target.value)}
              className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[14px] text-[#111B21] focus:outline-none focus:border-[#008069]"
            />
          </div>

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl text-[13.5px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[13.5px] font-semibold shadow-xs"
            >
              Create Study Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
