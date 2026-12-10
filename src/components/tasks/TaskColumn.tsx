import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { TaskCard } from "./TaskCard";
import { AddTaskInline } from "./AddTaskInline";
import { type OrbytProjectMember, type OrbytTask } from "@/lib/data";

export function TaskColumn({
  status,
  title,
  tasks,
  membersById,
  onCardClick,
  onAddTask,
}: {
  status: OrbytTask["status"];
  title: string;
  tasks: OrbytTask[];
  membersById: Map<number, OrbytProjectMember>;
  onCardClick: (task: OrbytTask) => void;
  onAddTask: (title: string) => Promise<void>;
}) {
  const { setNodeRef } = useDroppable({ id: status });

  return (
    <div className="flex flex-col gap-3 min-w-0">
      <div className="flex items-center gap-2">
        <h3 className="text-white text-[14px] font-[Unbounded]">{title}</h3>
        <span className="bg-[#2A2A2A] text-[#A1A1A1] rounded-[999px] px-2 py-0.5 text-[11px] font-[Proza_Libre]">
          {tasks.length}
        </span>
      </div>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex flex-col gap-2.5 min-h-[40px]">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              assignee={task.assigneeId ? membersById.get(task.assigneeId) : undefined}
              onClick={() => onCardClick(task)}
            />
          ))}
        </div>
      </SortableContext>
      <AddTaskInline onAdd={onAddTask} />
    </div>
  );
}
