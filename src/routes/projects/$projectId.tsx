import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Tag } from "@/components/Tag";
import { StatusBadge } from "@/components/StatusBadge";
import { JoinProjectModal } from "@/components/JoinProjectModal";
import { EditProjectModal } from "@/components/EditProjectModal";
import {
  fetchProject,
  fetchProjectMembers,
  fetchProjectTasks,
  fetchUser,
  type OrbytProject,
  type OrbytProjectMember,
  type OrbytTask,
} from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { relativeTime } from "@/lib/constants";

export const Route = createFileRoute("/projects/$projectId")({ component: PublicProjectPage });

function NeedSkillTag({ label, owned }: { label: string; owned: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-[18px] py-2 text-[14px] border rounded-[999px] font-[Proza_Libre] ${
        owned ? "border-green-500 text-green-400" : "border-[#2A2A2A] text-[#A1A1A1]"
      }`}
    >
      {label}
    </span>
  );
}

function PublicProjectPage() {
  const { projectId: projectIdParam } = Route.useParams();
  const projectId = Number(projectIdParam);
  const navigate = useNavigate();
  const { user: authUser, userId: authUserId, loading: authLoading } = useAuth();

  const [project, setProject] = useState<OrbytProject | null>(null);
  const [members, setMembers] = useState<OrbytProjectMember[]>([]);
  const [tasks, setTasks] = useState<OrbytTask[]>([]);
  const [mySkills, setMySkills] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinOpen, setJoinOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !authUser) navigate({ to: "/login" });
  }, [authUser, authLoading, navigate]);

  const load = async () => {
    const [projectData, memberData, taskData, meData] = await Promise.all([
      fetchProject(projectId),
      fetchProjectMembers(projectId),
      fetchProjectTasks(projectId),
      authUserId != null ? fetchUser(authUserId) : Promise.resolve(null),
    ]);
    setProject(projectData);
    setMembers(memberData);
    setTasks(taskData);
    setMySkills(meData?.skills ?? []);
    setLoading(false);
  };

  useEffect(() => {
    if (!authUser || authUserId == null) return;
    setLoading(true);
    void load();
  }, [projectId, authUser, authUserId]);

  if (loading || !project) {
    return (
      <DashboardLayout>
        <div className="text-[#A1A1A1] font-[Proza_Libre]">Loading...</div>
      </DashboardLayout>
    );
  }

  const isCaptain = authUserId != null && project.captainId === authUserId;
  const isMember = authUserId != null && project.memberIds.includes(authUserId);

  const tasksDone = tasks.filter((t) => t.status === "done").length;
  const totalTasks = tasks.length;
  const lastActivity =
    tasks.length === 0
      ? project.createdAt
      : relativeTime(
          tasks.reduce((latest, t) => (t.updatedAt > latest ? t.updatedAt : latest), tasks[0].updatedAt),
        );

  const neededCount = project.skillsNeed.length;
  const haveCount = project.skillsNeed.filter((n) => mySkills.includes(n.skill)).length;
  const needPct = neededCount > 0 ? (haveCount / neededCount) * 100 : 0;

  return (
    <DashboardLayout>
      <div className="flex items-center gap-2 text-[#8f8f8f] text-[13px] font-[Proza_Libre] mb-4">
        <Link to="/dashboard" className="hover:text-white transition">
          Discover
        </Link>
        <span>/</span>
        <span className="text-white">{project.name}</span>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
        <h1 className="text-white text-[32px] font-[Unbounded]">{project.name}</h1>
        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center rounded-[999px] border border-[#2A2A2A] text-white text-[13px] font-[Proza_Libre] px-5 py-2 hover:border-[#E2E2E2] transition"
        >
          Back to Discover
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[#A1A1A1] text-[13px] font-[Proza_Libre] mb-10">
        <StatusBadge status={project.status} />
        <span>Created {project.createdAt}</span>
        <span>Captain {members.find((m) => m.id === project.captainId)?.firstName ?? ""}</span>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-10">
        <div className="order-2 lg:order-1">
          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">About</h2>
          <p className="text-[#E2E2E2] text-[14px] font-[Proza_Libre] leading-[1.6]">
            {project.description}
          </p>
          {project.projectLink && (
            <a
              href={project.projectLink}
              target="_blank"
              rel="noreferrer"
              className="text-white text-[13px] font-[Proza_Libre] underline break-all mt-2 inline-block"
            >
              {project.projectLink}
            </a>
          )}

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3 mt-[34px]">
            Skills the team has
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {project.skillsHave.length === 0 ? (
              <span className="text-[#A1A1A1] text-[13px] font-[Proza_Libre]">-</span>
            ) : (
              project.skillsHave.map((s) => (
                <Tag key={s} small static>
                  {s}
                </Tag>
              ))
            )}
          </div>

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3 mt-[34px]">
            Skills the team needs
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {project.skillsNeed.length === 0 ? (
              <span className="text-[#A1A1A1] text-[13px] font-[Proza_Libre]">-</span>
            ) : (
              project.skillsNeed.map((n) => (
                <NeedSkillTag key={n.skill} label={n.skill} owned={mySkills.includes(n.skill)} />
              ))
            )}
          </div>
          {neededCount > 0 && (
            <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] mt-2">
              Green means you have this skill
            </p>
          )}

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3 mt-[34px]">
            Team
          </h2>
          <div className="flex flex-col gap-2">
            {members.map((m) => {
              const name = `${m.firstName} ${m.lastName}`;
              const content = (
                <>
                  <Avatar name={name} size={36} avatarUrl={m.avatarUrl} />
                  <span className="text-white text-[14px] font-[Proza_Libre]">{name}</span>
                  <span className="text-[#8f8f8f] text-[13px] font-[Proza_Libre] capitalize ml-auto">
                    {m.role}
                  </span>
                </>
              );
              return (
                <Link
                  key={m.id}
                  to="/profile/$userId"
                  params={{ userId: String(m.id) }}
                  className="flex items-center gap-3 py-3.5 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] hover:bg-[#141414] transition"
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-6 lg:sticky lg:top-[88px]">
            <h2 className="text-white text-[18px] font-bold font-[Proza_Libre] mb-1">
              Join this project
            </h2>
            {neededCount > 0 && (
              <>
                <p className="text-[#A1A1A1] text-[13px] font-[Proza_Libre] mb-2">
                  You have {haveCount} of {neededCount} skills this team needs.
                </p>
                <div className="h-1.5 rounded-[999px] bg-[#0A0A0A] overflow-hidden mb-5">
                  <div
                    className="h-full bg-white rounded-[999px]"
                    style={{ width: `${needPct}%` }}
                  />
                </div>
              </>
            )}

            <div className="flex flex-col gap-3 text-[14px] font-[Proza_Libre] mb-5">
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1A1]">Team size</span>
                <span className="text-white tabular-nums">{members.length} members</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1A1]">Progress</span>
                <span className="text-white tabular-nums">
                  {totalTasks === 0 ? "No tasks yet" : `${tasksDone} of ${totalTasks} tasks done`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1A1]">Last activity</span>
                <span className="text-white">{lastActivity}</span>
              </div>
            </div>

            {isCaptain ? (
              <Button full onClick={() => setEditOpen(true)}>
                Edit project
              </Button>
            ) : isMember ? (
              <Link to="/project/$projectId" params={{ projectId: String(project.id) }}>
                <Button full>Open workspace</Button>
              </Link>
            ) : project.status === "done" ? (
              <p className="text-center text-[#A1A1A1] text-[14px] font-[Proza_Libre] py-3.5">
                Completed
              </p>
            ) : (
              <Button full onClick={() => setJoinOpen(true)}>
                Join
              </Button>
            )}
          </div>
        </div>
      </div>

      <JoinProjectModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        projectName={project.name}
        projectId={project.id}
        captainId={project.captainId}
        skillsNeeded={project.skillsNeed}
      />

      {isCaptain && (
        <EditProjectModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          project={project}
          onSaved={load}
          onDeleted={() => navigate({ to: "/dashboard" })}
        />
      )}
    </DashboardLayout>
  );
}
