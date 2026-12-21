import { useState } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Input, Textarea, FieldLabel } from "./Input";
import { SkillPicker } from "./SkillPicker";
import { CloseIcon } from "./CloseIcon";
import { updateProject, deleteProject, type OrbytProject } from "@/lib/data";
import { useToast } from "./Toast";

export function EditProjectModal({
  open,
  onClose,
  project,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  project: OrbytProject;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [have, setHave] = useState<string[]>(project.skillsHave);
  const [need, setNeed] = useState<{ skill: string }[]>(project.skillsNeed);
  const [link, setLink] = useState(project.projectLink || "");
  const [confirming, setConfirming] = useState(false);
  const { show } = useToast();

  const toggleHave = (s: string) =>
    setHave((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));
  const toggleNeed = (s: string) =>
    setNeed((p) =>
      p.find((n) => n.skill === s) ? p.filter((n) => n.skill !== s) : [...p, { skill: s }],
    );

  const save = async () => {
    const trimmedLink = link.trim();
    if (trimmedLink && !/^https?:\/\//i.test(trimmedLink)) {
      show("Project link must start with http:// or https://");
      return;
    }
    await updateProject(project.id, {
      name: name.trim() || project.name,
      description: description.slice(0, 300),
      projectLink: trimmedLink || undefined,
      have,
      need,
    });
    show("Project saved");
    onSaved();
    onClose();
  };

  const del = async () => {
    await deleteProject(project.id);
    show("Project deleted");
    onDeleted();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      hideClose
      panelClassName="relative bg-[#1A1A1A] border border-[#2A2A2A] rounded-[20px] w-full max-w-[560px] max-h-[88vh] flex flex-col"
    >
      <div className="flex items-center justify-between gap-3 p-6 pb-4">
        <h2 className="text-white text-[22px] sm:text-[24px]">Edit Project</h2>
        <button
          onClick={onClose}
          aria-label="Close"
          className="w-[34px] h-[34px] flex-shrink-0 inline-flex items-center justify-center rounded-full border border-[#2A2A2A] text-[#A1A1A1] hover:text-white hover:border-[#E2E2E2] transition"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6">
        <div className="flex flex-col gap-3.5">
          <div>
            <FieldLabel>Project name</FieldLabel>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Description</FieldLabel>
            <Textarea
              rows={4}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="text-[11px] text-[#A1A1A1] font-[Proza_Libre] mt-1 text-right">
              {description.length}/300
            </div>
          </div>
          <div>
            <FieldLabel>Have skills</FieldLabel>
            <SkillPicker selected={have} onToggle={toggleHave} />
          </div>
          <div>
            <FieldLabel>Need skills</FieldLabel>
            <SkillPicker selected={need.map((n) => n.skill)} onToggle={toggleNeed} />
          </div>
          <div>
            <FieldLabel>Project link</FieldLabel>
            <Input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://github.com/..."
            />
            <p className="text-[11px] text-[#A1A1A1] mt-1 font-[Proza_Libre]">
              Must start with http:// or https://
            </p>
          </div>

          {!confirming ? (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="text-[#FF6B6B] text-[13px] font-[Proza_Libre] text-center mt-2 hover:underline"
            >
              Delete project
            </button>
          ) : (
            <div className="flex flex-col gap-2 mt-2">
              <p className="text-[#A1A1A1] text-[13px] font-[Proza_Libre] text-center">
                Are you sure? This cannot be undone.
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" full onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
                <Button variant="danger" full onClick={del}>
                  Yes, delete
                </Button>
              </div>
            </div>
          )}
        </div>
        <div className="pb-6" />
      </div>

      <div className="flex gap-2 p-6 pt-4 border-t border-[#2A2A2A]">
        <Button variant="ghost" full onClick={onClose}>
          Cancel
        </Button>
        <Button full onClick={save}>
          Save changes
        </Button>
      </div>
    </Modal>
  );
}
