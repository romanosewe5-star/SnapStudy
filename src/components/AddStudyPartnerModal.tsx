import React, { useState } from "react";
import { UserPlus, X } from "lucide-react";

interface AddStudyPartnerModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (name: string, subject: string) => void;
}

export const AddStudyPartnerModal: React.FC<AddStudyPartnerModalProps> = ({
  open,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), subject.trim() || "All Subjects");
    setName("");
    setSubject("");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add 1-on-1 Study Partner"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 bg-[#008069] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            <h2 className="font-display font-bold text-[16px]">
              Add 1-on-1 Study Partner
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          <div>
            <label
              htmlFor="partner-name-input"
              className="block text-[12.5px] font-semibold text-[#111B21] mb-1"
            >
              Partner Name
            </label>
            <input
              id="partner-name-input"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Alex Mwangi"
              className="w-full min-h-[42px] rounded-xl border border-black/15 px-3 text-[14px] text-[#111B21] focus:outline-none focus:border-[#008069]"
            />
          </div>

          <div>
            <label
              htmlFor="partner-subject-input"
              className="block text-[12.5px] font-semibold text-[#111B21] mb-1"
            >
              Shared Study Subject
            </label>
            <input
              id="partner-subject-input"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Organic Chemistry"
              className="w-full min-h-[42px] rounded-xl border border-black/15 px-3 text-[14px] text-[#111B21] focus:outline-none focus:border-[#008069]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-xl text-[13.5px] font-semibold text-[#54656F] hover:bg-[#F0F2F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-[#008069] hover:bg-[#006D5B] text-white text-[13.5px] font-bold"
            >
              Add Partner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
