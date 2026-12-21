import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { SelectChevron } from "@/components/SelectChevron";
import { ProjectCard } from "@/components/ProjectCard";
import { UserCard } from "@/components/UserCard";
import {
  fetchAllProjects,
  fetchAllUsers,
  fetchProjectMatchScores,
  type OrbytProject,
  type OrbytUser,
} from "@/lib/data";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/dashboard")({ component: Dashboard });

const FILTERS = ["All", "Projects", "Users", "Best Matches", "Newly Added"] as const;
const STATUS_FILTERS = ["All Status", "Looking for Team", "In Progress", "Done"] as const;

function Dashboard() {
  const navigate = useNavigate();
  const { user, userId, loading: authLoading } = useAuth();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("All Status");
  const [sort, setSort] = useState("Match Score");
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<OrbytProject[]>([]);
  const [users, setUsers] = useState<OrbytUser[]>([]);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      setLoading(true);
      const [allProjects, allUsers, matchScores] = await Promise.all([
        fetchAllProjects(),
        fetchAllUsers(),
        fetchProjectMatchScores(userId),
      ]);

      // Filter out own projects and attach match scores (from v_match_scores).
      const projectsWithScores = allProjects
        .filter((p) => p.captainId !== userId)
        .map((p) => ({ ...p, matchScore: matchScores.get(p.id) }));

      // No user-to-user matching view exists in the schema - "recommended users"
      // falls back to existing connections as a simple, DB-sourced ordering signal
      // instead of a JS-computed skill-overlap score.
      const usersWithoutSelf = allUsers
        .filter((u) => u.id !== userId)
        .slice()
        .sort((a, b) => b.connectionCount - a.connectionCount);

      setProjects(projectsWithScores);
      setUsers(usersWithoutSelf);
      setLoading(false);
    };
    load();
  }, [userId]);

  const recommendedProjects = useMemo(
    () =>
      projects
        .filter((p) => p.status !== "done")
        .slice()
        .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0))
        .slice(0, 4),
    [projects],
  );

  const recommendedUsers = useMemo(() => users.slice(0, 4), [users]);

  const filteredProjects = useMemo(() => {
    const q = search.toLowerCase();
    let filtered = projects.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.skillsHave.some((s) => s.toLowerCase().includes(q)) ||
        p.skillsNeed.some((n) => n.skill.toLowerCase().includes(q)),
    );

    // Apply status filter
    if (statusFilter !== "All Status") {
      const statusMap = {
        "Looking for Team": "looking_for_team",
        "In Progress": "in_progress",
        Done: "done",
      };
      filtered = filtered.filter(
        (p) => p.status === statusMap[statusFilter as keyof typeof statusMap],
      );
    }

    return filtered;
  }, [search, projects, statusFilter]);

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.skills.some((s) => s.toLowerCase().includes(q)),
    );
  }, [search, users]);

  const showProjects =
    filter === "All" ||
    filter === "Projects" ||
    filter === "Best Matches" ||
    filter === "Newly Added";
  const showUsers = filter === "All" || filter === "Users";

  return (
    <DashboardLayout>
      <div className="w-full">
        <div className="mb-8">
          <div className="relative">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#A1A1A1"
              strokeWidth="2"
              className="absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <Input
              className="!rounded-[999px] !pl-12"
              placeholder="Search projects, skills, users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex justify-between items-center mt-4 gap-3 flex-wrap">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`whitespace-nowrap rounded-[999px] px-[18px] py-2 text-[14px] font-[Proza_Libre] transition border ${filter === f ? "bg-white text-black border-white" : "bg-[#1A1A1A] text-[#A1A1A1] border-[#2A2A2A] hover:border-[#E2E2E2]"}`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="flex gap-2 items-center">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as (typeof STATUS_FILTERS)[number])
                  }
                  className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[999px] pl-3.5 pr-10 py-2 text-[#A1A1A1] text-[14px] font-[Proza_Libre] peer"
                >
                  {STATUS_FILTERS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <SelectChevron className="peer-focus:rotate-180" />
              </div>
              <div className="relative">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[999px] pl-3.5 pr-10 py-2 text-[#A1A1A1] text-[14px] font-[Proza_Libre] peer"
                >
                  <option>Match Score</option>
                  <option>Newest</option>
                </select>
                <SelectChevron className="peer-focus:rotate-180" />
              </div>
            </div>
          </div>
        </div>

        <h2 className="text-white text-[18px] mb-5">Recommended for you</h2>
        {loading ? (
          <div className="flex gap-4 overflow-x-auto scrollbar-hide">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="shimmer rounded-[16px] w-[300px] h-[280px] flex-shrink-0" />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory"
          >
            {recommendedProjects.map((p) => {
              const captain = users.find((u) => u.id === p.captainId);
              return (
                <ProjectCard
                  key={p.id}
                  project={p}
                  recommended
                  captainName={captain ? `${captain.firstName} ${captain.lastName}` : "Captain"}
                />
              );
            })}
            {recommendedUsers.map((u) => (
              <UserCard key={u.id} user={u} recommended />
            ))}
          </motion.div>
        )}

        {showProjects && (
          <>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
              className="text-white text-[18px] mt-12 mb-5"
            >
              All projects
            </motion.h2>
            {loading ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="shimmer rounded-[16px] h-[260px]" />
                ))}
              </div>
            ) : filteredProjects.length === 0 ? (
              <EmptyState
                onReset={() => {
                  setSearch("");
                  setFilter("All");
                }}
              />
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
                {filteredProjects.map((p) => {
                  const captain = users.find((u) => u.id === p.captainId);
                  return (
                    <ProjectCard
                      key={p.id}
                      project={p}
                      captainName={captain ? `${captain.firstName} ${captain.lastName}` : "Captain"}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}

        {showUsers && (
          <>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
              className="text-white text-[18px] mt-12 mb-5"
            >
              All users
            </motion.h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
              {filteredUsers.map((u) => (
                <UserCard key={u.id} user={u} />
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center text-center py-16">
      <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-full w-20 h-20 flex items-center justify-center mb-5">
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#A1A1A1"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
      </div>
      <h3 className="text-white text-[18px] mb-2">No results found</h3>
      <p className="text-[#A1A1A1] text-[14px] font-[Proza_Libre] mb-5">
        Try changing the search or filter
      </p>
      <Button variant="ghost" onClick={onReset}>
        Reset filters
      </Button>
    </div>
  );
}
