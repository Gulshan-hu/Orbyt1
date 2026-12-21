const STATUS_CONFIG = {
  looking_for_team: {
    label: "Looking for Team",
    color: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  },
  in_progress: {
    label: "In Progress",
    color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  },
  done: { label: "Done", color: "bg-green-500/20 text-green-400 border-green-500/30" },
};

export function StatusBadge({
  status,
}: {
  status: "looking_for_team" | "in_progress" | "done";
}) {
  const { label, color } = STATUS_CONFIG[status];
  return (
    <span
      className={`${color} border rounded-[999px] px-3 py-1 text-[11px] font-[Proza_Libre] whitespace-nowrap`}
    >
      {label}
    </span>
  );
}
