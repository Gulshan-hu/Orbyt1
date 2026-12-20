import { useState } from "react";

export function AddTaskInline({ onAdd }: { onAdd: (title: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const cancel = () => {
    setEditing(false);
    setTitle("");
  };

  const submit = async () => {
    if (saving) return;
    const trimmed = title.trim();
    if (!trimmed) {
      cancel();
      return;
    }
    setSaving(true);
    try {
      await onAdd(trimmed);
      setTitle("");
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="w-full flex items-center gap-2 text-[#A1A1A1] hover:text-white text-[13px] font-[Proza_Libre] px-4 py-2.5 transition"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        Add task
      </button>
    );
  }

  return (
    <input
      autoFocus
      value={title}
      disabled={saving}
      onChange={(e) => setTitle(e.target.value)}
      onBlur={submit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          void submit();
        }
        if (e.key === "Escape") cancel();
      }}
      placeholder="Task title…"
      className="w-full bg-[#0A0A0A] border border-[#2A2A2A] rounded-[999px] px-4 py-2.5 text-[13px] text-white font-[Proza_Libre] placeholder:text-[#A1A1A1] focus:outline-none focus:border-[#E2E2E2]"
    />
  );
}
