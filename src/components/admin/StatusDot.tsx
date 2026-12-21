export const STATUS_META: Record<string, { label: string; color: string }> = {
  looking_for_team: { label: "Looking for a team", color: "#5aa2ff" },
  in_progress: { label: "In progress", color: "#f0c24a" },
  done: { label: "Done", color: "#4bd37b" },
};

export function StatusDot({ status, className = "" }: { status: string; className?: string }) {
  const meta = STATUS_META[status] ?? { label: status, color: "#8f8f8f" };
  return (
    <span
      className={`inline-flex items-center gap-2 text-[14px] font-[Proza_Libre] text-white ${className}`}
    >
      <span
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ background: meta.color }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
