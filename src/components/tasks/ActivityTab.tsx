import { type OrbytTaskActivity } from "@/lib/data";

const STATUS_LABEL: Record<string, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

function describe(a: OrbytTaskActivity): string {
  switch (a.action) {
    case "created":
      return `${a.actorName} created "${a.taskTitle}"`;
    case "status_changed":
      return `${a.actorName} moved "${a.taskTitle}" to ${STATUS_LABEL[a.toValue ?? ""] ?? a.toValue}`;
    case "assigned":
      return a.toValue
        ? `${a.actorName} assigned "${a.taskTitle}" to ${a.toValue}`
        : `${a.actorName} unassigned "${a.taskTitle}"`;
    case "deleted":
      return `${a.actorName} deleted "${a.taskTitle}"`;
    default:
      return `${a.actorName} updated "${a.taskTitle}"`;
  }
}

export function ActivityTab({ activity }: { activity: OrbytTaskActivity[] }) {
  if (activity.length === 0) {
    return <p className="text-[#A1A1A1] font-[Proza_Libre]">No activity yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {activity.map((a) => (
        <div
          key={a.id}
          className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[12px] px-4 py-3 text-[13px] font-[Proza_Libre]"
        >
          <span className="text-white">{describe(a)}</span>
          <span className="text-[#A1A1A1]"> · {a.createdAt}</span>
        </div>
      ))}
    </div>
  );
}
