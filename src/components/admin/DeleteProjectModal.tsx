import { useState } from "react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";

export function DeleteProjectModal({
  open,
  onClose,
  projectTitle,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  projectTitle: string;
  onConfirm: () => void;
}) {
  const [value, setValue] = useState("");
  const matches = value.trim() === projectTitle;

  const handleClose = () => {
    setValue("");
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <h2 className="text-white text-[20px] mb-3">Delete project</h2>
      <p className="text-[#8f8f8f] text-[14px] font-[Proza_Libre] mb-4 leading-[1.6]">
        Removes "{projectTitle}", its team links and all tasks. This cannot be undone. Type the
        project name to confirm.
      </p>
      <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={projectTitle} />
      <div className="flex gap-2 mt-6">
        <Button variant="ghost" full onClick={handleClose}>
          Cancel
        </Button>
        <Button variant="danger" full disabled={!matches} onClick={onConfirm}>
          Delete project
        </Button>
      </div>
    </Modal>
  );
}
