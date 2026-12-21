import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { STATUS_META } from "@/components/admin/StatusDot";
import { DeleteProjectModal } from "@/components/admin/DeleteProjectModal";
import { Tag } from "@/components/Tag";
import { useToast } from "@/components/Toast";
import {
  deleteProject,
  fetchAdminProjectDetail,
  updateProjectStatus,
  type OrbytAdminProjectDetail,
} from "@/lib/data";
import { relativeTime } from "@/lib/constants";

export const Route = createFileRoute("/admin/projects/$projectId")({
  component: AdminProjectDetailPage,
});

const STATUS_OPTIONS: OrbytAdminProjectDetail["status"][] = [
  "looking_for_team",
  "in_progress",
  "done",
];

function AdminProjectDetailPage() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const { show } = useToast();
  const [project, setProject] = useState<OrbytAdminProjectDetail | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);

  const load = () => {
    void fetchAdminProjectDetail(Number(projectId)).then(setProject);
  };

  useEffect(load, [projectId]);

  if (!project) return <div className="text-[#8f8f8f] font-[Proza_Libre]">Loading...</div>;

  const totalTasks = project.tasksDone + project.tasksInProgress + project.tasksTodo;

  const handleStatusChange = async (status: OrbytAdminProjectDetail["status"]) => {
    try {
      await updateProjectStatus(project.id, status);
      setProject({ ...project, status });
      show(`Project status updated to ${STATUS_META[status].label}`);
    } catch {
      show("Could not update project status.");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteProject(project.id);
      show("Project deleted.");
      navigate({ to: "/admin", search: { tab: "projects", status: undefined } });
    } catch {
      show("Could not delete project.");
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 text-[#8f8f8f] text-[13px] font-[Proza_Libre] mb-4">
        <Link
          to="/admin"
          search={{ tab: "overview", status: undefined }}
          className="hover:text-white transition"
        >
          Admin
        </Link>
        <span>/</span>
        <Link
          to="/admin"
          search={{ tab: "projects", status: undefined }}
          className="hover:text-white transition"
        >
          Projects
        </Link>
        <span>/</span>
        <span className="text-white">{project.title}</span>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
        <h1 className="text-white text-[26px] font-[Unbounded]">{project.title}</h1>
        <div className="flex items-center gap-3">
          <select
            value={project.status}
            onChange={(e) =>
              handleStatusChange(e.target.value as OrbytAdminProjectDetail["status"])
            }
            className="bg-[#1A1A1A] text-white text-[13px] border border-[#2A2A2A] rounded-[999px] px-4 py-2 font-[Proza_Libre]"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>
          <Link
            to="/project/$projectId"
            params={{ projectId: String(project.id) }}
            className="inline-flex items-center justify-center rounded-[999px] border border-[#2A2A2A] text-white text-[13px] font-[Proza_Libre] px-5 py-2 hover:border-[#E2E2E2] transition"
          >
            Open workspace
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#8f8f8f] text-[13px] font-[Proza_Libre] mb-8">
        <span>Captain {project.captainName}</span>
        <span>|</span>
        <span>{project.team.length} members</span>
        <span>|</span>
        <span>
          {project.tasksDone} of {totalTasks} tasks done
        </span>
        <span>|</span>
        <span>Last activity {relativeTime(project.lastActivityAt)}</span>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-10">
        <div>
          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">About</h2>
          <p className="text-[#E2E2E2] text-[14px] font-[Proza_Libre] leading-[1.6]">
            {project.description}
          </p>
          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noreferrer"
              className="text-white text-[13px] font-[Proza_Libre] underline break-all mt-2 inline-block"
            >
              {project.link}
            </a>
          )}

          <div className="border-t border-[#2A2A2A] my-6" />

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">Tasks</h2>
          {totalTasks === 0 ? (
            <p className="text-[#8f8f8f] text-[14px] font-[Proza_Libre]">No tasks yet.</p>
          ) : (
            <>
              <div className="h-2 rounded-[999px] overflow-hidden flex mb-3 bg-[#1A1A1A]">
                <div
                  style={{
                    width: `${(project.tasksDone / totalTasks) * 100}%`,
                    background: "#E2E2E2",
                  }}
                />
                <div
                  style={{
                    width: `${(project.tasksInProgress / totalTasks) * 100}%`,
                    background: "#5A5A5A",
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-[Proza_Libre] text-[#8f8f8f]">
                <span>Done {project.tasksDone}</span>
                <span>In progress {project.tasksInProgress}</span>
                <span>To do {project.tasksTodo}</span>
                {project.tasksOverdue > 0 && (
                  <span className="text-[#f0c24a]">{project.tasksOverdue} overdue</span>
                )}
              </div>
            </>
          )}

          <div className="border-t border-[#2A2A2A] my-6" />

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">Team</h2>
          {project.team.length === 0 ? (
            <p className="text-[#8f8f8f] text-[14px] font-[Proza_Libre]">No members yet.</p>
          ) : (
            <div>
              <div className="grid grid-cols-[1fr_auto_auto] gap-4 text-[#8f8f8f] text-[12px] font-[Proza_Libre] pb-2 border-b border-[#2A2A2A]">
                <span>Member</span>
                <span>Role</span>
                <span>Tasks done</span>
              </div>
              {project.team.map((m) => (
                <div
                  key={m.id}
                  className="grid grid-cols-[1fr_auto_auto] gap-4 items-center py-3 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] text-[14px] font-[Proza_Libre] hover:bg-[#141414] transition"
                >
                  <span className="text-white">{m.name}</span>
                  <span className="text-[#8f8f8f] capitalize">{m.role}</span>
                  <span className="text-[#8f8f8f] tabular-nums">
                    {m.tasksDone} of {m.tasksTotal}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-[#2A2A2A] my-6" />

          <div className="border border-[#3A1A1A] rounded-[16px] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-white text-[15px] font-bold font-[Proza_Libre]">
                Delete this project
              </div>
              <div className="text-[#8f8f8f] text-[13px] font-[Proza_Libre] mt-1">
                Removes the project, its team links and all tasks. This cannot be undone.
              </div>
            </div>
            <button
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center justify-center rounded-[999px] border border-[#3A1A1A] text-[#FF6B6B] text-[13px] font-[Proza_Libre] px-5 py-2.5 hover:bg-[#1A0A0A] transition"
            >
              Delete project
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">
            Skills the team has
          </h2>
          <div className="flex flex-wrap gap-1.5 mb-8">
            {project.skillsHave.length === 0 ? (
              <span className="text-[#8f8f8f] text-[13px] font-[Proza_Libre]">-</span>
            ) : (
              project.skillsHave.map((s) => (
                <Tag key={s} small static>
                  {s}
                </Tag>
              ))
            )}
          </div>

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">
            Skills the team needs
          </h2>
          <div className="flex flex-wrap gap-1.5 mb-8">
            {project.skillsNeed.length === 0 ? (
              <span className="text-[#8f8f8f] text-[13px] font-[Proza_Libre]">-</span>
            ) : (
              project.skillsNeed.map((s) => (
                <Tag key={s} small static>
                  {s}
                </Tag>
              ))
            )}
          </div>

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">Activity</h2>
          {project.activity.length === 0 ? (
            <p className="text-[#8f8f8f] text-[13px] font-[Proza_Libre]">No activity yet.</p>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                {(showAllActivity ? project.activity : project.activity.slice(0, 8)).map((a) => (
                  <div key={a.id} className="flex gap-2.5 text-[13px] font-[Proza_Libre]">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#2A2A2A] flex-shrink-0 mt-1.5"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-white">{a.description}</div>
                      <div className="text-[#8f8f8f] mt-0.5">{relativeTime(a.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
              {!showAllActivity && project.activity.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllActivity(true)}
                  className="text-[#8f8f8f] text-[13px] font-[Proza_Libre] hover:text-white transition mt-4"
                >
                  View all
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <DeleteProjectModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        projectTitle={project.title}
        onConfirm={handleDelete}
      />
    </div>
  );
}
