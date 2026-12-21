import { Modal } from "@/components/Modal";
import { Button } from "@/components/Button";

export function BlockUserModal({
  open,
  onClose,
  userName,
  isBlocked,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  userName: string;
  isBlocked: boolean;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose}>
      <h2 className="text-white text-[20px] mb-3">
        {isBlocked ? "Unblock user" : "Block this user"}
      </h2>
      <p className="text-[#8f8f8f] text-[14px] font-[Proza_Libre] mb-6 leading-[1.6]">
        {isBlocked
          ? `${userName} will be able to sign in and send requests again.`
          : `${userName} can no longer sign in or send requests. You can unblock them later.`}
      </p>
      <div className="flex gap-2">
        <Button variant="ghost" full onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" full onClick={onConfirm}>
          {isBlocked ? "Unblock user" : "Block user"}
        </Button>
      </div>
    </Modal>
  );
}
