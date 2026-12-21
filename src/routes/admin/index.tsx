import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Input } from "@/components/Input";
import { Tag } from "@/components/Tag";
import { StatusDot } from "@/components/admin/StatusDot";
import { Pagination } from "@/components/admin/Pagination";
import {
  fetchAdminOverview,
  fetchAdminUsers,
  fetchAdminProjects,
  type OrbytAdminOverview,
  type OrbytAdminUser,
  type OrbytAdminProjectRow,
} from "@/lib/data";
import { relativeTime, formatDate, daysSince } from "@/lib/constants";

type Tab = "overview" | "users" | "projects";

const PAGE_SIZE = 10;

export const Route = createFileRoute("/admin/")({
  validateSearch: (search: Record<string, unknown>) => ({
    tab: (search.tab === "users" || search.tab === "projects" ? search.tab : "overview") as Tab,
    status: typeof search.status === "string" ? search.status : undefined,
  }),
  component: AdminIndexPage,
});

const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "users", label: "Users" },
  { key: "projects", label: "Projects" },
];

function ChevronRight() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

function AdminIndexPage() {
  const navigate = useNavigate();
  const { tab, status } = Route.useSearch();

  const setTab = (t: Tab) =>
    navigate({ to: "/admin", search: { tab: t, status: t === "projects" ? status : undefined } });

  const goToProjects = (s?: string) =>
    navigate({ to: "/admin", search: { tab: "projects", status: s } });

  return (
    <div>
      <h1 className="text-white text-[22px] font-[Unbounded] mb-5">Admin</h1>
      <div className="flex gap-7 border-b border-[#2A2A2A] mb-8">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`pb-3 text-[15px] font-[Proza_Libre] border-b-2 transition ${
              tab === t.key
                ? "border-white text-white"
                : "border-transparent text-[#8f8f8f] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab onNavigateProjects={goToProjects} />}
      {tab === "users" && <UsersTab />}
      {tab === "projects" && <ProjectsTab initialStatus={status} />}
    </div>
  );
}

function OverviewTab({ onNavigateProjects }: { onNavigateProjects: (status?: string) => void }) {
  const [data, setData] = useState<OrbytAdminOverview | null>(null);

  useEffect(() => {
    void fetchAdminOverview().then(setData);
  }, []);

  if (!data) return <div className="text-[#8f8f8f] font-[Proza_Libre]">Loading...</div>;

  const total = data.byStatus.looking + data.byStatus.inProgress + data.byStatus.done;
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);

  const needsAttentionRows = [
    {
      key: "stale-in-progress",
      label: `In-progress projects with no activity for 14 days${
        data.needsAttention.staleInProgress.names.length > 0
          ? ` · ${data.needsAttention.staleInProgress.names.join(", ")}`
          : ""
      }`,
      count: data.needsAttention.staleInProgress.count,
      onClick: () => onNavigateProjects("in_progress"),
    },
    {
      key: "stale-pending",
      label: "Pending connection requests older than 7 days",
      count: data.needsAttention.stalePending.count,
      // No dedicated admin connections list exists in this route set (only Users and
      // Projects tabs), so this row has nowhere relevant to send the admin - it stays
      // informational only, without a chevron.
      onClick: null,
    },
    {
      key: "stale-looking",
      label: "Projects looking for a team with no new member this week",
      count: data.needsAttention.staleLookingForTeam.count,
      onClick: () => onNavigateProjects("looking_for_team"),
    },
  ].filter((r) => r.count > 0);

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-10">
      <div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-10">
          {[
            { label: "Users", value: data.totalUsers },
            { label: "Projects in progress", value: data.inProgressCount },
            { label: "Looking for a team", value: data.lookingForTeamCount },
            { label: "Pending requests", value: data.pendingConnectionsCount },
          ].map((s) => (
            <div key={s.label}>
              <div className="text-white text-[32px] font-bold font-[Proza_Libre] tabular-nums">
                {s.value}
              </div>
              <div className="text-[#8f8f8f] text-[13px] font-[Proza_Libre] mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {needsAttentionRows.length > 0 && (
          <div className="mb-10">
            <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-1">
              Needs attention
            </h2>
            <div className="flex flex-col">
              {needsAttentionRows.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  disabled={!r.onClick}
                  onClick={r.onClick ?? undefined}
                  className={`w-full text-left flex items-center justify-between gap-3 py-3.5 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] text-[14px] font-[Proza_Libre] text-[#8f8f8f] ${
                    r.onClick
                      ? "hover:bg-[#141414] hover:text-white transition cursor-pointer"
                      : "cursor-default"
                  }`}
                >
                  <span>{r.label}</span>
                  <span className="flex items-center gap-2 text-white tabular-nums flex-shrink-0">
                    {r.count}
                    {r.onClick && <ChevronRight />}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-1">
            Recent activity
          </h2>
          <div className="flex flex-col">
            {data.recentActivity.length === 0 && (
              <p className="text-[#8f8f8f] font-[Proza_Libre] py-4">No recent activity.</p>
            )}
            {data.recentActivity.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 py-3.5 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] text-[14px] font-[Proza_Libre] hover:bg-[#141414] transition"
              >
                <span className="text-[#8f8f8f] min-w-0 truncate">
                  <span className="text-white font-bold">{a.actorName}</span> {a.rest}
                </span>
                <span className="text-[#8f8f8f] text-[13px] flex-shrink-0">
                  {relativeTime(a.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">
          Projects by status
        </h2>
        <div className="h-2 rounded-[999px] overflow-hidden flex mb-3 bg-[#1A1A1A]">
          {data.byStatus.looking > 0 && (
            <div style={{ width: `${pct(data.byStatus.looking)}%`, background: "#5aa2ff" }} />
          )}
          {data.byStatus.inProgress > 0 && (
            <div style={{ width: `${pct(data.byStatus.inProgress)}%`, background: "#f0c24a" }} />
          )}
          {data.byStatus.done > 0 && (
            <div style={{ width: `${pct(data.byStatus.done)}%`, background: "#4bd37b" }} />
          )}
        </div>
        <div className="flex flex-wrap gap-4 text-[13px] font-[Proza_Libre] text-[#8f8f8f] mb-10">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: "#5aa2ff" }} />
            Looking {data.byStatus.looking}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: "#f0c24a" }} />
            In progress {data.byStatus.inProgress}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: "#4bd37b" }} />
            Done {data.byStatus.done}
          </span>
        </div>

        <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-1">Skill gap</h2>
        <p className="text-[#8f8f8f] text-[13px] font-[Proza_Libre] mb-4">
          Skills projects need compared with skills users have
        </p>
        <div className="flex flex-col gap-5">
          {data.skillGap.length === 0 && (
            <p className="text-[#8f8f8f] text-[13px] font-[Proza_Libre]">
              No skill gaps right now.
            </p>
          )}
          {data.skillGap.map((s) => (
            <div key={s.skill}>
              <div className="flex items-center justify-between text-[14px] font-[Proza_Libre] mb-1.5">
                <span className="text-white">{s.skill}</span>
                <span className="text-[#8f8f8f] tabular-nums">
                  need {s.need}, have {s.have}
                </span>
              </div>
              <div className="h-1.5 rounded-[999px] bg-[#1A1A1A] overflow-hidden">
                <div
                  className="h-full bg-[#E2E2E2] rounded-[999px]"
                  style={{ width: `${Math.min(100, (s.have / s.need) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UsersTab() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<OrbytAdminUser[] | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "Admins" | "Blocked">("All");
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    void fetchAdminUsers().then(setUsers);
  }, []);

  const counts = useMemo(
    () => ({
      All: users?.length ?? 0,
      Admins: users?.filter((u) => u.role === "admin").length ?? 0,
      Blocked: users?.filter((u) => u.isBlocked).length ?? 0,
    }),
    [users],
  );

  const filtered = useMemo(() => {
    if (!users) return [];
    let list = users;
    if (filter === "Admins") list = list.filter((u) => u.role === "admin");
    if (filter === "Blocked") list = list.filter((u) => u.isBlocked);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (u) =>
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.university ?? "").toLowerCase().includes(q),
      );
    }
    return [...list].sort((a, b) =>
      sortDesc ? (a.createdAt > b.createdAt ? -1 : 1) : a.createdAt > b.createdAt ? 1 : -1,
    );
  }, [users, filter, search, sortDesc]);

  useEffect(() => {
    setPage(1);
  }, [filter, search, sortDesc]);

  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!users) return <div className="text-[#8f8f8f] font-[Proza_Libre]">Loading...</div>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email or university"
          className="max-w-[360px]"
        />
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {(["All", "Admins", "Blocked"] as const).map((f) => (
            <Tag key={f} selected={filter === f} onClick={() => setFilter(f)}>
              {f} {counts[f]}
            </Tag>
          ))}
        </div>
      </div>

      <div className="hidden md:grid grid-cols-[2fr_1.4fr_1.6fr_1fr_16px] gap-4 text-[#8f8f8f] text-[12px] font-[Proza_Libre] pb-3 border-b border-[#2A2A2A]">
        <span>User</span>
        <span>University</span>
        <span>Skills</span>
        <button
          type="button"
          onClick={() => setSortDesc((v) => !v)}
          className="text-left hover:text-white transition"
        >
          Joined {sortDesc ? "↓" : "↑"}
        </button>
        <span />
      </div>

      {filtered.length === 0 ? (
        <p className="text-[#8f8f8f] font-[Proza_Libre] py-8">No users match your search.</p>
      ) : (
        pageItems.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() =>
              navigate({ to: "/admin/users/$userId", params: { userId: String(u.id) } })
            }
            className="w-full grid grid-cols-[1fr_16px] md:grid-cols-[2fr_1.4fr_1.6fr_1fr_16px] gap-4 items-center py-4 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] text-left hover:bg-[#141414] transition"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar name={`${u.firstName} ${u.lastName}`} size={36} avatarUrl={u.avatarUrl} />
              <div className="min-w-0">
                <div className="text-white text-[14px] font-[Proza_Libre] truncate">
                  {u.firstName} {u.lastName}{" "}
                  {u.role === "admin" && <span className="text-[#8f8f8f] text-[12px]">Admin</span>}
                </div>
                <div className="text-[#8f8f8f] text-[12px] truncate">{u.email}</div>
              </div>
            </div>
            <div className="hidden md:block min-w-0">
              <div className="text-white text-[14px] truncate">{u.university || "-"}</div>
              <div className="text-[#8f8f8f] text-[12px] truncate">{u.major || "-"}</div>
            </div>
            <div className="hidden md:flex flex-wrap items-center gap-1.5">
              {u.skills.length === 0 ? (
                <span className="text-[#8f8f8f] text-[13px]">-</span>
              ) : (
                <>
                  {u.skills.slice(0, 3).map((s) => (
                    <Tag key={s} small static>
                      {s}
                    </Tag>
                  ))}
                  {u.skills.length > 3 && (
                    <span className="text-[#8f8f8f] text-[12px]">+{u.skills.length - 3}</span>
                  )}
                </>
              )}
            </div>
            <div className="hidden md:block text-[#8f8f8f] text-[13px]">
              {formatDate(u.createdAt)}
            </div>
            <ChevronRight />
          </button>
        ))
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
    </div>
  );
}

const PROJECT_FILTERS = ["All", "Looking for a team", "In progress", "Done"] as const;
type ProjectFilter = (typeof PROJECT_FILTERS)[number];
const FILTER_TO_STATUS: Record<ProjectFilter, OrbytAdminProjectRow["status"] | null> = {
  All: null,
  "Looking for a team": "looking_for_team",
  "In progress": "in_progress",
  Done: "done",
};

function ProjectsTab({ initialStatus }: { initialStatus?: string }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<OrbytAdminProjectRow[] | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ProjectFilter>("All");
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    void fetchAdminProjects().then(setProjects);
  }, []);

  useEffect(() => {
    if (initialStatus === "looking_for_team") setFilter("Looking for a team");
    else if (initialStatus === "in_progress") setFilter("In progress");
    else if (initialStatus === "done") setFilter("Done");
  }, [initialStatus]);

  const counts = useMemo(() => {
    const c: Record<ProjectFilter, number> = {
      All: projects?.length ?? 0,
      "Looking for a team": 0,
      "In progress": 0,
      Done: 0,
    };
    for (const p of projects ?? []) {
      if (p.status === "looking_for_team") c["Looking for a team"] += 1;
      if (p.status === "in_progress") c["In progress"] += 1;
      if (p.status === "done") c.Done += 1;
    }
    return c;
  }, [projects]);

  const filtered = useMemo(() => {
    if (!projects) return [];
    let list = projects;
    const s = FILTER_TO_STATUS[filter];
    if (s) list = list.filter((p) => p.status === s);
    const q = search.trim().toLowerCase();
    if (q)
      list = list.filter(
        (p) => p.title.toLowerCase().includes(q) || p.captainName.toLowerCase().includes(q),
      );
    return [...list].sort((a, b) =>
      sortDesc
        ? a.lastActivityAt > b.lastActivityAt
          ? -1
          : 1
        : a.lastActivityAt > b.lastActivityAt
          ? 1
          : -1,
    );
  }, [projects, filter, search, sortDesc]);

  useEffect(() => {
    setPage(1);
  }, [filter, search, sortDesc]);

  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!projects) return <div className="text-[#8f8f8f] font-[Proza_Libre]">Loading...</div>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects"
          className="max-w-[360px]"
        />
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {PROJECT_FILTERS.map((f) => (
            <Tag key={f} selected={filter === f} onClick={() => setFilter(f)}>
              {f} {counts[f]}
            </Tag>
          ))}
        </div>
      </div>

      <div className="hidden md:grid grid-cols-[2fr_1.3fr_0.6fr_1.4fr_1.2fr_16px] gap-4 text-[#8f8f8f] text-[12px] font-[Proza_Libre] pb-3 border-b border-[#2A2A2A]">
        <span>Project</span>
        <span>Status</span>
        <span>Team</span>
        <span>Tasks</span>
        <button
          type="button"
          onClick={() => setSortDesc((v) => !v)}
          className="text-left hover:text-white transition"
        >
          Last activity {sortDesc ? "↓" : "↑"}
        </button>
        <span />
      </div>

      {filtered.length === 0 ? (
        <p className="text-[#8f8f8f] font-[Proza_Libre] py-8">No projects match your search.</p>
      ) : (
        pageItems.map((p) => {
          const inactiveDays = daysSince(p.lastActivityAt);
          const isInactive = p.status === "in_progress" && inactiveDays >= 14;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                navigate({ to: "/admin/projects/$projectId", params: { projectId: String(p.id) } })
              }
              className="w-full grid grid-cols-[1fr_16px] md:grid-cols-[2fr_1.3fr_0.6fr_1.4fr_1.2fr_16px] gap-4 items-center py-4 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] text-left hover:bg-[#141414] transition"
            >
              <div className="min-w-0">
                <div className="text-white text-[14px] font-[Proza_Libre] truncate">{p.title}</div>
                <div className="text-[#8f8f8f] text-[12px] truncate">{p.captainName}</div>
              </div>
              <div className="hidden md:block">
                <StatusDot status={p.status} />
              </div>
              <div className="hidden md:block text-white text-[14px] tabular-nums">
                {p.teamCount}
              </div>
              <div className="hidden md:flex items-center gap-2">
                {p.tasksTotal === 0 ? (
                  <span className="text-[#8f8f8f] text-[13px]">-</span>
                ) : (
                  <>
                    <div className="flex-1 h-1.5 rounded-[999px] bg-[#1A1A1A] overflow-hidden min-w-[60px]">
                      <div
                        className="h-full bg-white rounded-[999px]"
                        style={{ width: `${(p.tasksDone / p.tasksTotal) * 100}%` }}
                      />
                    </div>
                    <span className="text-[#8f8f8f] text-[12px] whitespace-nowrap tabular-nums">
                      {p.tasksDone} of {p.tasksTotal}
                    </span>
                  </>
                )}
              </div>
              <div className="hidden md:block text-[13px]">
                {isInactive ? (
                  <span className="text-[#f0c24a]">Inactive {inactiveDays} days</span>
                ) : (
                  <span className="text-[#8f8f8f]">{relativeTime(p.lastActivityAt)}</span>
                )}
              </div>
              <ChevronRight />
            </button>
          );
        })
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
    </div>
  );
}
