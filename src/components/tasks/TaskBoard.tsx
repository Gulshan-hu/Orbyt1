import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Tag } from "@/components/Tag";
import { Select } from "@/components/Input";
import { useToast } from "@/components/Toast";
import { TaskColumn } from "./TaskColumn";
import { TaskCard } from "./TaskCard";
import { TaskModal } from "./TaskModal";
import { ActivityTab } from "./ActivityTab";
import {
  computeTaskPosition,
  createTask,
  fetchProjectActivity,
  fetchProjectTasks,
  moveTask,
  renumberTaskColumn,
  taskPositionGapTooSmall,
  type OrbytProjectMember,
  type OrbytTask,
  type OrbytTaskActivity,
} from "@/lib/data";

const COLUMNS: { key: OrbytTask["status"]; label: string }[] = [
  { key: "todo", label: "To do" },
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" },
];

export function TaskBoard({
  projectId,
  currentUserId,
  isCaptain,
  members,
  tasks,
  setTasks,
  onReload,
}: {
  projectId: number;
  currentUserId: number | null;
  isCaptain: boolean;
  members: OrbytProjectMember[];
  tasks: OrbytTask[];
  setTasks: React.Dispatch<React.SetStateAction<OrbytTask[]>>;
  onReload: () => Promise<void>;
}) {
  const [tab, setTab] = useState<"Board" | "Activity">("Board");
  const [activity, setActivity] = useState<OrbytTaskActivity[]>([]);
  const [activityLoaded, setActivityLoaded] = useState(false);
  const [myTasksOnly, setMyTasksOnly] = useState(false);
  const [assigneeFilter, setAssigneeFilter] = useState<number | null>(null);
  const [activeTask, setActiveTask] = useState<OrbytTask | null>(null);
  const [selectedTask, setSelectedTask] = useState<OrbytTask | null>(null);
  const { show } = useToast();

  const membersById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const visibleTasks = tasks.filter((t) => {
    if (myTasksOnly && t.assigneeId !== currentUserId) return false;
    if (assigneeFilter !== null && t.assigneeId !== assigneeFilter) return false;
    return true;
  });

  const columns = COLUMNS.map((c) => ({
    ...c,
    tasks: visibleTasks.filter((t) => t.status === c.key).sort((a, b) => a.position - b.position),
  }));

  const loadActivity = async () => {
    const rows = await fetchProjectActivity(projectId);
    setActivity(rows);
    setActivityLoaded(true);
  };

  const openTab = (next: "Board" | "Activity") => {
    setTab(next);
    if (next === "Activity" && !activityLoaded) void loadActivity();
  };

  const findColumnOf = (id: number | string): OrbytTask["status"] | undefined => {
    if (typeof id === "number" || !isNaN(Number(id))) {
      const t = tasks.find((x) => x.id === Number(id));
      if (t) return t.status;
    }
    return COLUMNS.find((c) => c.key === id)?.key;
  };

  const handleDragStart = (event: DragStartEvent) => {
    const t = tasks.find((x) => x.id === Number(event.active.id));
    setActiveTask(t ?? null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = Number(active.id);
    const activeTaskRow = tasks.find((t) => t.id === activeId);
    if (!activeTaskRow) return;

    const overColumn = findColumnOf(over.id);
    if (!overColumn || overColumn === activeTaskRow.status) return;

    setTasks((prev) => prev.map((t) => (t.id === activeId ? { ...t, status: overColumn } : t)));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = Number(active.id);
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const targetStatus = findColumnOf(over.id) ?? task.status;
    const columnTasks = tasks
      .filter((t) => t.id !== taskId && t.status === targetStatus)
      .sort((a, b) => a.position - b.position);

    const overTaskId = Number(over.id);
    const overIndex = columnTasks.findIndex((t) => t.id === overTaskId);
    const insertIndex = overIndex === -1 ? columnTasks.length : overIndex;

    const prevTask = columnTasks[insertIndex - 1] ?? null;
    const nextTask = columnTasks[insertIndex] ?? null;
    const position = computeTaskPosition(prevTask?.position ?? null, nextTask?.position ?? null);

    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: targetStatus, position } : t)),
    );

    try {
      await moveTask(taskId, targetStatus, position);
      if (taskPositionGapTooSmall(prevTask?.position ?? null, nextTask?.position ?? null)) {
        await renumberTaskColumn(projectId, targetStatus);
        await onReload();
      }
    } catch {
      setTasks(previousTasks);
      show("Failed to move task");
    }
  };

  const addTask = async (status: OrbytTask["status"], title: string) => {
    if (currentUserId == null) return;
    const columnTasks = tasks.filter((t) => t.status === status);
    const lastPosition = columnTasks.length
      ? Math.max(...columnTasks.map((t) => t.position))
      : null;
    const position = computeTaskPosition(lastPosition, null);
    try {
      const created = await createTask({ projectId, title, createdBy: currentUserId, position });
      setTasks((prev) => [...prev, { ...created, status }]);
      if (status !== "todo") await moveTask(created.id, status, position);
    } catch {
      show("Failed to add task");
    }
  };

  return (
    <div>
      <div className="flex items-center gap-6 border-b border-[#2A2A2A]">
        {(["Board", "Activity"] as const).map((t) => (
          <button
            key={t}
            onClick={() => openTab(t)}
            className={`pb-3 text-[15px] font-[Proza_Libre] border-b-2 transition ${tab === t ? "border-white text-white" : "border-transparent text-[#A1A1A1] hover:text-white"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Board" && (
        <>
          <div className="flex flex-wrap items-center gap-3 mt-5">
            <Tag selected={myTasksOnly} onClick={() => setMyTasksOnly((p) => !p)} small>
              My tasks
            </Tag>
            <Select
              value={assigneeFilter ?? ""}
              onChange={(e) => setAssigneeFilter(e.target.value ? Number(e.target.value) : null)}
              className="!w-auto !py-2 !text-[13px]"
            >
              <option value="">All assignees</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.firstName} {m.lastName}
                </option>
              ))}
            </Select>
          </div>

          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
              {columns.map((c) => (
                <TaskColumn
                  key={c.key}
                  status={c.key}
                  title={c.label}
                  tasks={c.tasks}
                  membersById={membersById}
                  onCardClick={setSelectedTask}
                  onAddTask={(title) => addTask(c.key, title)}
                />
              ))}
            </div>
            <DragOverlay>
              {activeTask && (
                <TaskCard
                  task={activeTask}
                  assignee={
                    activeTask.assigneeId ? membersById.get(activeTask.assigneeId) : undefined
                  }
                  onClick={() => {}}
                />
              )}
            </DragOverlay>
          </DndContext>
        </>
      )}

      {tab === "Activity" && (
        <div className="mt-5">
          <ActivityTab activity={activity} />
        </div>
      )}

      {selectedTask && (
        <TaskModal
          open={!!selectedTask}
          onClose={() => setSelectedTask(null)}
          task={selectedTask}
          members={members}
          canDelete={isCaptain || selectedTask.createdBy === currentUserId}
          onSaved={() => {
            void onReload();
            if (tab === "Activity") void loadActivity();
          }}
          onDeleted={() => {
            void onReload();
            if (tab === "Activity") void loadActivity();
          }}
        />
      )}
    </div>
  );
}
