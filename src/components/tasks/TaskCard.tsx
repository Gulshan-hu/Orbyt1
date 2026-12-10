import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Avatar } from "@/components/Avatar";
import { type OrbytProjectMember, type OrbytTask } from "@/lib/data";

const PRIORITY_STYLES: Record<OrbytTask["priority"], string> = {
  low: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  high: "bg-[#FF6B6B]/20 text-[#FF6B6B] border-[#FF6B6B]/30",
};

function isOverdue(task: OrbytTask): boolean {
  if (!task.dueDate || task.status === "done") return false;
  return new Date(task.dueDate).getTime() < Date.now();
}

function formatDueDate(dueDate: string): string {
  return new Date(dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function TaskCard({
  task,
  assignee,
  onClick,
}: {
  task: OrbytTask;
  assignee?: OrbytProjectMember;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const overdue = isOverdue(task);

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
      }}
      onClick={onClick}
      className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-4 hover:border-[#E2E2E2] transition cursor-pointer"
    >
      <div className="flex justify-between items-start gap-2">
        <span className="text-white text-[14px] font-[Proza_Libre] leading-[1.4]">
          {task.title}
        </span>
        <span
          className={`border rounded-[999px] px-2 py-0.5 text-[10px] font-[Proza_Libre] whitespace-nowrap flex-shrink-0 ${PRIORITY_STYLES[task.priority]}`}
        >
          {task.priority}
        </span>
      </div>
      <div className="flex items-center justify-between mt-3">
        {assignee ? (
          <Avatar
            name={`${assignee.firstName} ${assignee.lastName}`}
            size={24}
            avatarUrl={assignee.avatarUrl}
          />
        ) : (
          <span className="text-[#A1A1A1] text-[11px] font-[Proza_Libre]">Unassigned</span>
        )}
        {task.dueDate && (
          <span
            className={`text-[11px] font-[Proza_Libre] ${overdue ? "text-[#FF6B6B]" : "text-[#A1A1A1]"}`}
          >
            {formatDueDate(task.dueDate)}
          </span>
        )}
      </div>
    </div>
  );
}
