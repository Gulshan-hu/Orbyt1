import { useEffect, useRef, useState } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Tag } from "./Tag";
import { Avatar } from "./Avatar";
import { CloseIcon } from "./CloseIcon";
import { type OrbytProject } from "@/lib/data";
import { updateProjectStatus } from "@/lib/data";
import { useToast } from "./Toast";

type ProjectStatus = "looking_for_team" | "in_progress" | "done";

const STATUS_OPTIONS: Array<{
  value: ProjectStatus;
  label: string;
  color: string;
}> = [
  { value: "looking_for_team", label: "Looking for Team", color: "#5aa2ff" },
  { value: "in_progress", label: "In Progress", color: "#f0c24a" },
  { value: "done", label: "Done", color: "#4bd37b" },
];

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#8f8f8f"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function StatusDropdown({
  status,
  disabled,
  onChange,
}: {
  status: ProjectStatus;
  disabled: boolean;
  onChange: (status: ProjectStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = STATUS_OPTIONS.find((o) => o.value === status) ?? STATUS_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClickOutside);
    return () => window.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-3.5 bg-[#0A0A0A] border border-[#2A2A2A] rounded-[999px] pl-3.5 pr-4 py-1.5 text-[13px] font-[Proza_Libre] text-white hover:border-[#E2E2E2] transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className="inline-flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: current.color }}
            aria-hidden="true"
          />
          {current.label}
        </span>
        <ChevronDown open={open} />
      </button>
      {open && (
        <div
          className="absolute right-0 top-[calc(100%+6px)] z-10 w-[260px] bg-[#141414] border border-[#2A2A2A] rounded-[16px] p-1.5"
          style={{ boxShadow: "0 18px 40px rgba(0,0,0,.55)" }}
        >
          {STATUS_OPTIONS.map((option) => {
            const selected = option.value === status;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (!selected) onChange(option.value);
                }}
                className={`w-full h-[42px] flex items-center justify-between gap-2 text-left pl-3.5 pr-3 rounded-[12px] text-[14px] font-[Proza_Libre] transition ${
                  selected ? "text-white" : "text-[#A1A1A1] hover:bg-[#1d1d1d] hover:text-white"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: option.color }}
                    aria-hidden="true"
                  />
                  {option.label}
                </span>
                {selected && <CheckIcon />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ProjectDetailModal({
  open,
  onClose,
  project,
  isCaptain,
  isMember,
  onConnect,
  onEdit,
  onOpenWorkspace,
  members,
  onStatusChange,
}: {
  open: boolean;
  onClose: () => void;
  project: OrbytProject;
  isCaptain: boolean;
  isMember?: boolean;
  onConnect: () => void;
  onEdit: () => void;
  onOpenWorkspace?: () => void;
  members?: Array<{ id: number; firstName: string; lastName: string }>;
  onStatusChange?: () => void;
}) {
  const displayMembers = members || [];
  const { show } = useToast();
  const [changingStatus, setChangingStatus] = useState(false);

  const handleStatusChange = async (newStatus: ProjectStatus) => {
    setChangingStatus(true);
    try {
      await updateProjectStatus(project.id, newStatus);
      show(`Project status updated to ${newStatus.replace(/_/g, " ")}`);
      onStatusChange?.();
    } catch (error) {
      show("Failed to update project status");
    } finally {
      setChangingStatus(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      hideClose
      panelClassName="relative bg-[#1A1A1A] border border-[#2A2A2A] rounded-[20px] w-full max-w-[640px] max-h-[88vh] flex flex-col"
    >
      <div className="flex items-start justify-between gap-3 p-6 pb-4">
        <div className="min-w-0">
          <h2 className="text-white text-[22px] sm:text-[24px] truncate">{project.name}</h2>
          <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] mt-1">
            Created {project.createdAt}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {isCaptain ? (
            <StatusDropdown
              status={project.status}
              disabled={changingStatus}
              onChange={handleStatusChange}
            />
          ) : (
            <span className="inline-flex items-center gap-2 bg-[#0A0A0A] border border-[#2A2A2A] rounded-[999px] px-3 py-1.5 text-[13px] font-[Proza_Libre] text-white">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{
                  background:
                    STATUS_OPTIONS.find((o) => o.value === project.status)?.color ?? "#8f8f8f",
                }}
                aria-hidden="true"
              />
              {STATUS_OPTIONS.find((o) => o.value === project.status)?.label ?? project.status}
            </span>
          )}
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-[34px] h-[34px] flex-shrink-0 inline-flex items-center justify-center rounded-full border border-[#2A2A2A] text-[#A1A1A1] hover:text-white hover:border-[#E2E2E2] transition"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6">
        <p className="text-[#E2E2E2] text-[14px] font-[Proza_Libre] leading-[1.6]">
          {project.description}
        </p>

        <div className="mt-5" />
        <div className="text-[12px] text-[#A1A1A1] font-[Proza_Libre] mb-1.5">Have</div>
        <div className="flex flex-wrap gap-1.5">
          {project.skillsHave.map((s) => (
            <Tag key={s} small static>
              {s}
            </Tag>
          ))}
        </div>

        <div className="text-[12px] text-[#A1A1A1] font-[Proza_Libre] mt-4 mb-1.5">Need</div>
        <div className="flex flex-wrap gap-1.5">
          {project.skillsNeed.map((n) => (
            <Tag key={n.skill} small static>
              {n.skill}
            </Tag>
          ))}
        </div>

        {displayMembers.length > 0 && (
          <>
            <div className="mt-5" />
            <div className="text-[12px] text-[#A1A1A1] font-[Proza_Libre] mb-2">Team</div>
            <div className="flex flex-col gap-2">
              {displayMembers.map((m) => {
                const n = `${m.firstName} ${m.lastName}`;
                return (
                  <div key={m.id} className="flex items-center gap-2">
                    <Avatar name={n} size={28} />
                    <span className="text-white text-[13px] font-[Proza_Libre]">{n}</span>
                    {m.id === project.captainId && (
                      <span className="bg-[#2A2A2A] text-[#E2E2E2] rounded-[999px] px-2 py-0.5 text-[11px] font-[Proza_Libre]">
                        Captain
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {project.projectLink && (
          <>
            <div className="mt-5" />
            <a
              href={project.projectLink}
              target="_blank"
              rel="noreferrer"
              className="text-white text-[13px] font-[Proza_Libre] underline break-all"
            >
              {project.projectLink}
            </a>
          </>
        )}
        <div className="pb-6" />
      </div>

      <div className="flex flex-col min-[481px]:flex-row gap-2 p-6 pt-4">
        <Button variant="ghost" full onClick={onClose}>
          Close
        </Button>
        {isMember && onOpenWorkspace && (
          <Button variant="secondary" full onClick={onOpenWorkspace}>
            Open workspace
          </Button>
        )}
        {isCaptain ? (
          <Button full onClick={onEdit}>
            Edit project
          </Button>
        ) : (
          <Button full onClick={onConnect}>
            Connect
          </Button>
        )}
      </div>
    </Modal>
  );
}
