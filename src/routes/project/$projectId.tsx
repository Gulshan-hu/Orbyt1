import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { TaskBoard } from "@/components/tasks/TaskBoard";
import {
  fetchProject,
  fetchProjectMembers,
  fetchProjectTasks,
  type OrbytProject,
  type OrbytProjectMember,
  type OrbytTask,
} from "@/lib/data";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/project/$projectId")({ component: ProjectWorkspacePage });

function ProjectWorkspacePage() {
  const { projectId: projectIdParam } = Route.useParams();
  const projectId = Number(projectIdParam);
  const navigate = useNavigate();
  const { user: authUser, userId: authUserId, loading: authLoading } = useAuth();

  const [project, setProject] = useState<OrbytProject | null>(null);
  const [members, setMembers] = useState<OrbytProjectMember[]>([]);
  const [tasks, setTasks] = useState<OrbytTask[]>([]);
  const [checkedMembership, setCheckedMembership] = useState(false);

  useEffect(() => {
    if (!authLoading && !authUser) navigate({ to: "/login" });
  }, [authUser, authLoading, navigate]);

  const loadTasks = async () => {
    setTasks(await fetchProjectTasks(projectId));
  };

  useEffect(() => {
    if (!authUser || authUserId == null) return;

    (async () => {
      const [projectData, memberData] = await Promise.all([
        fetchProject(projectId),
        fetchProjectMembers(projectId),
      ]);
      setProject(projectData);
      setMembers(memberData);
      setCheckedMembership(true);

      if (projectData && memberData.some((m) => m.id === authUserId)) {
        setTasks(await fetchProjectTasks(projectId));
      }
    })();
  }, [projectId, authUser, authUserId]);

  useEffect(() => {
    if (!checkedMembership) return;
    const isMember = authUserId != null && members.some((m) => m.id === authUserId);
    if (!project || !isMember) navigate({ to: "/dashboard" });
  }, [checkedMembership, project, members, authUserId, navigate]);

  if (!project || !checkedMembership) return null;

  const isMember = authUserId != null && members.some((m) => m.id === authUserId);
  if (!isMember) return null;

  const isCaptain = project.captainId === authUserId;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const progressPct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-white text-[22px]">{project.name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <StatusBadge status={project.status} />
            <div className="flex">
              {members.slice(0, 6).map((m, i) => (
                <div
                  key={m.id}
                  style={{ marginLeft: i ? -8 : 0 }}
                  className="ring-2 ring-black rounded-full"
                >
                  <Avatar name={`${m.firstName} ${m.lastName}`} size={28} avatarUrl={m.avatarUrl} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 min-w-[180px]">
          <div className="flex-1 h-2 bg-[#2A2A2A] rounded-[999px] overflow-hidden">
            <div
              className="h-full bg-white rounded-[999px] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] whitespace-nowrap">
            {doneCount} / {tasks.length} done
          </span>
        </div>
      </div>

      <div className="mt-8">
        <TaskBoard
          projectId={projectId}
          currentUserId={authUserId}
          isCaptain={isCaptain}
          members={members}
          tasks={tasks}
          setTasks={setTasks}
          onReload={loadTasks}
        />
      </div>
    </DashboardLayout>
  );
}
