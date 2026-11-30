import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Tag } from "@/components/Tag";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/Toast";
import {
  deleteProject,
  fetchAllProjects,
  fetchAllUsersForAdmin,
  fetchPlatformStats,
  setUserBlocked,
  updateProjectStatus,
  type OrbytAdminUser,
  type OrbytPlatformStats,
  type OrbytProject,
} from "@/lib/data";

export const Route = createFileRoute("/admin")({ component: AdminPage });

const TABS = ["Users", "Projects", "Stats"] as const;
const STATUS_OPTIONS: OrbytProject["status"][] = ["looking_for_team", "in_progress", "done"];
const STATUS_LABEL: Record<OrbytProject["status"], string> = {
  looking_for_team: "Looking for Team",
  in_progress: "In Progress",
  done: "Done",
};

function AdminPage() {
  const navigate = useNavigate();
  const { user, profile, userId, loading: authLoading } = useAuth();
  const { show } = useToast();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Users");
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<OrbytAdminUser[]>([]);
  const [projects, setProjects] = useState<OrbytProject[]>([]);
  const [stats, setStats] = useState<OrbytPlatformStats | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (profile && profile.role !== "admin") {
      navigate({ to: "/dashboard" });
    }
  }, [user, profile, authLoading, navigate]);

  useEffect(() => {
    if (!profile || profile.role !== "admin") return;
    const load = async () => {
      setLoading(true);
      const [allUsers, allProjects, platformStats] = await Promise.all([
        fetchAllUsersForAdmin(),
        fetchAllProjects(),
        fetchPlatformStats(),
      ]);
      setUsers(allUsers);
      setProjects(allProjects);
      setStats(platformStats);
      setLoading(false);
    };
    void load();
  }, [profile]);

  if (!profile || profile.role !== "admin") return null;

  const captainName = (id: number) => {
    const u = users.find((u) => u.id === id);
    return u ? `${u.firstName} ${u.lastName}` : `User #${id}`;
  };

  const handleToggleBlocked = async (target: OrbytAdminUser) => {
    try {
      await setUserBlocked(target.id, !target.isBlocked);
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, isBlocked: !target.isBlocked } : u)),
      );
      show(target.isBlocked ? "User unblocked." : "User blocked.");
    } catch {
      show("Could not update user.");
    }
  };

  const handleStatusChange = async (project: OrbytProject, status: OrbytProject["status"]) => {
    try {
      await updateProjectStatus(project.id, status);
      setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, status } : p)));
    } catch {
      show("Could not update project status.");
    }
  };

  const handleDeleteProject = async (project: OrbytProject) => {
    try {
      await deleteProject(project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      show("Project deleted.");
    } catch {
      show("Could not delete project.");
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-white text-[22px] font-[Unbounded] mb-5">Admin</h1>
      <div className="flex gap-2 mb-6">
        {TABS.map((t) => (
          <Tag key={t} selected={tab === t} onClick={() => setTab(t)}>
            {t}
          </Tag>
        ))}
      </div>

      {loading ? (
        <div className="text-[#A1A1A1] font-[Proza_Libre]">Loading...</div>
      ) : tab === "Users" ? (
        <div className="flex flex-col gap-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex items-center gap-3 bg-[#111111] border border-[#2A2A2A] rounded-[14px] p-3"
            >
              <Avatar name={`${u.firstName} ${u.lastName}`} size={36} avatarUrl={u.avatarUrl} />
              <div className="min-w-0 flex-1">
                <div className="text-white text-[14px] font-[Proza_Libre] truncate">
                  {u.firstName} {u.lastName}{" "}
                  {u.role === "admin" && (
                    <span className="text-[#A1A1A1] text-[12px]">(admin)</span>
                  )}
                </div>
                <div className="text-[#A1A1A1] text-[12px] truncate">{u.email}</div>
              </div>
              <span
                className={`text-[12px] px-3 py-1 rounded-full ${u.isBlocked ? "bg-[#1A0A0A] text-[#FF6B6B]" : "bg-[#0A1A0A] text-[#6BFF8F]"}`}
              >
                {u.isBlocked ? "Blocked" : "Active"}
              </span>
              {u.role !== "admin" && u.id !== userId && (
                <Button
                  variant={u.isBlocked ? "ghost" : "danger"}
                  className="px-4 py-2 text-[12px]"
                  onClick={() => handleToggleBlocked(u)}
                >
                  {u.isBlocked ? "Unblock" : "Block"}
                </Button>
              )}
            </div>
          ))}
        </div>
      ) : tab === "Projects" ? (
        <div className="flex flex-col gap-2">
          {projects.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-3 bg-[#111111] border border-[#2A2A2A] rounded-[14px] p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="text-white text-[14px] font-[Proza_Libre] truncate">{p.name}</div>
                <div className="text-[#A1A1A1] text-[12px] truncate">
                  Captain: {captainName(p.captainId)}
                </div>
              </div>
              <select
                value={p.status}
                onChange={(e) => handleStatusChange(p, e.target.value as OrbytProject["status"])}
                className="bg-[#1A1A1A] text-white text-[12px] border border-[#2A2A2A] rounded-[8px] px-2 py-1"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              <Button
                variant="danger"
                className="px-4 py-2 text-[12px]"
                onClick={() => handleDeleteProject(p)}
              >
                Delete
              </Button>
            </div>
          ))}
        </div>
      ) : (
        stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Users", value: stats.totalUsers },
              { label: "Total Projects", value: stats.totalProjects },
              { label: "Accepted Connections", value: stats.totalConnections },
              { label: "Total Ratings", value: stats.totalRatings },
            ].map((s) => (
              <div
                key={s.label}
                className="bg-[#111111] border border-[#2A2A2A] rounded-[14px] p-5"
              >
                <div className="text-white text-[28px] font-[Unbounded]">{s.value}</div>
                <div className="text-[#A1A1A1] text-[13px] font-[Proza_Libre] mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        )
      )}
    </DashboardLayout>
  );
}
