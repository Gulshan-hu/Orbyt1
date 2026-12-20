import { useState } from "react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/Button";
import { Input, Textarea, Select, FieldLabel } from "@/components/Input";
import { useToast } from "@/components/Toast";
import { deleteTask, updateTask, type OrbytProjectMember, type OrbytTask } from "@/lib/data";

export function TaskModal({
  open,
  onClose,
  task,
  members,
  canDelete,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  task: OrbytTask;
  members: OrbytProjectMember[];
  canDelete: boolean;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [priority, setPriority] = useState<OrbytTask["priority"]>(task.priority);
  const [status, setStatus] = useState<OrbytTask["status"]>(task.status);
  const [assigneeId, setAssigneeId] = useState<string>(
    task.assigneeId != null ? String(task.assigneeId) : "",
  );
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { show } = useToast();

  const save = async () => {
    const trimmed = title.trim();
    if (!trimmed) {
      show("Title can't be empty");
      return;
    }
    setSaving(true);
    try {
      await updateTask(task.id, {
        title: trimmed,
        description: description.trim() || null,
        priority,
        status,
        assigneeId: assigneeId ? Number(assigneeId) : null,
        dueDate: dueDate || null,
      });
      show("Task saved");
      onSaved();
      onClose();
    } catch {
      show("Failed to save task");
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    try {
      await deleteTask(task.id);
      show("Task deleted");
      onDeleted();
      onClose();
    } catch {
      show("Failed to delete task");
    }
  };

  return (
    <Modal open={open} onClose={onClose}>
      <h2 className="text-white text-[20px] mb-5">Task</h2>
      <div className="flex flex-col gap-3.5 max-h-[65vh] overflow-y-auto pr-1">
        <div>
          <FieldLabel>Title</FieldLabel>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <FieldLabel>Description</FieldLabel>
          <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Priority</FieldLabel>
            <Select
              value={priority}
              onChange={(e) => setPriority(e.target.value as OrbytTask["priority"])}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Status</FieldLabel>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrbytTask["status"])}
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </Select>
          </div>
        </div>
        <div>
          <FieldLabel>Assignee</FieldLabel>
          <Select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.firstName} {m.lastName}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel>Due date</FieldLabel>
          <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
      </div>

      {confirming ? (
        <div className="flex gap-2 mt-6">
          <Button variant="ghost" full onClick={() => setConfirming(false)}>
            Cancel
          </Button>
          <Button variant="danger" full onClick={del}>
            Confirm delete
          </Button>
        </div>
      ) : (
        <div className="flex gap-2 mt-6">
          <Button variant="ghost" full onClick={onClose}>
            Close
          </Button>
          {canDelete && (
            <Button variant="danger" full onClick={() => setConfirming(true)}>
              Delete
            </Button>
          )}
          <Button full disabled={saving} onClick={save}>
            Save
          </Button>
        </div>
      )}
    </Modal>
  );
}
