import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { relativeTime, daysSince } from "./constants";

export interface OrbytUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  university: string;
  major: string;
  avatarUrl?: string;
  averageRating: number;
  skills: string[];
  projectCount: number;
  connectionCount: number;
  matchScore?: number;
}

export interface OrbytProject {
  id: number;
  captainId: number;
  name: string;
  description: string;
  projectLink?: string;
  status: "looking_for_team" | "in_progress" | "done";
  createdAt: string;
  skillsHave: string[];
  skillsNeed: { skill: string }[];
  memberIds: number[];
  matchScore?: number;
}

export interface OrbytRating {
  id: number;
  fromUserId: number;
  toUserId: number;
  projectId: number;
  overallScore: number;
  communication: number;
  timeliness: number;
  technicalSkill: number;
  teamwork: number;
  comment: string;
  createdAt: string;
}

export interface OrbytProjectReview {
  id: number;
  projectId: number;
  reviewerId: number;
  reviewerName: string;
  stars: number;
  comment: string | null;
  createdAt: string;
}

export interface OrbytPendingRequest {
  id: number;
  fromUser: OrbytUser;
  projectId: number | null;
  projectName: string | null;
  message: string | null;
  createdAt: string;
}

export interface OrbytSkill {
  id: number;
  name: string;
  category: string;
}

export interface OrbytShowcaseProject {
  id: number;
  title: string;
  description: string;
  link?: string;
  captainName: string;
  teamMembersText: string;
  skillsText: string;
  avgReview: number | null;
}

// ---------- Skills (src/lib/mock-data.ts is gone - this is the only source now) ----------

export async function fetchAllSkills(): Promise<OrbytSkill[]> {
  const { data } = await supabase.from("skills").select("*").order("category").order("skill_name");
  return (data ?? []).map((s) => ({ id: s.skill_id, name: s.skill_name, category: s.category }));
}

async function resolveSkillIdMap(names: string[]): Promise<Map<string, number>> {
  if (!names.length) return new Map();
  const { data } = await supabase
    .from("skills")
    .select("skill_id, skill_name")
    .in("skill_name", names);
  return new Map((data ?? []).map((s) => [s.skill_name, s.skill_id]));
}

// ---------- Loaders ----------

async function loadAllSkillsByUser(): Promise<Map<number, string[]>> {
  const { data } = await supabase.from("user_skills").select("user_id, skills(skill_name)");
  const map = new Map<number, string[]>();
  for (const r of data ?? []) {
    const name = (r as unknown as { skills: { skill_name: string } | null }).skills?.skill_name;
    if (!name) continue;
    const arr = map.get(r.user_id) ?? [];
    arr.push(name);
    map.set(r.user_id, arr);
  }
  return map;
}

async function loadProjectMembers() {
  const { data } = await supabase.from("project_members").select("project_id, user_id");
  const byProject = new Map<number, number[]>();
  const byUser = new Map<number, number[]>();
  for (const r of data ?? []) {
    const a = byProject.get(r.project_id) ?? [];
    a.push(r.user_id);
    byProject.set(r.project_id, a);
    const b = byUser.get(r.user_id) ?? [];
    b.push(r.project_id);
    byUser.set(r.user_id, b);
  }
  return { byProject, byUser };
}

async function loadProjectSkills() {
  const { data } = await supabase
    .from("project_skills")
    .select("project_id, skill_type, skills(skill_name)");
  const have = new Map<number, string[]>();
  const need = new Map<number, { skill: string }[]>();
  for (const r of data ?? []) {
    const name = (r as unknown as { skills: { skill_name: string } | null }).skills?.skill_name;
    if (!name) continue;
    if (r.skill_type === "have") {
      const a = have.get(r.project_id) ?? [];
      a.push(name);
      have.set(r.project_id, a);
    } else {
      const a = need.get(r.project_id) ?? [];
      a.push({ skill: name });
      need.set(r.project_id, a);
    }
  }
  return { have, need };
}

async function loadAverageRatings(): Promise<Map<number, number>> {
  const { data } = await supabase.from("v_user_avg_rating").select("user_id, avg_overall");
  return new Map((data ?? []).map((r) => [r.user_id, Number(r.avg_overall) || 0]));
}

async function loadConnectionCounts(): Promise<Map<number, number>> {
  const { data } = await supabase
    .from("connections")
    .select("sender_id, receiver_id")
    .eq("status", "accepted");
  const cc = new Map<number, number>();
  for (const c of data ?? []) {
    cc.set(c.sender_id, (cc.get(c.sender_id) ?? 0) + 1);
    cc.set(c.receiver_id, (cc.get(c.receiver_id) ?? 0) + 1);
  }
  return cc;
}

function rowToUser(
  row: {
    user_id: number;
    first_name: string;
    last_name: string;
    email: string;
    university: string | null;
    major: string | null;
    avatar_url: string | null;
  },
  skills: string[],
  projectIds: number[],
  connectionCount: number,
  averageRating: number,
): OrbytUser {
  return {
    id: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    university: row.university ?? "",
    major: row.major ?? "",
    avatarUrl: row.avatar_url ?? undefined,
    averageRating,
    skills,
    projectCount: projectIds.length,
    connectionCount,
  };
}

function rowToProject(
  row: {
    project_id: number;
    captain_id: number;
    title: string;
    description: string;
    link: string | null;
    status: string;
    created_at: string;
  },
  have: string[],
  need: { skill: string }[],
  memberIds: number[],
): OrbytProject {
  const allMembers = memberIds.includes(row.captain_id)
    ? memberIds
    : [row.captain_id, ...memberIds];
  return {
    id: row.project_id,
    captainId: row.captain_id,
    name: row.title,
    description: row.description,
    projectLink: row.link ?? undefined,
    status: (row.status as OrbytProject["status"]) || "looking_for_team",
    createdAt: relativeTime(row.created_at),
    skillsHave: have,
    skillsNeed: need,
    memberIds: allMembers,
  };
}

export async function fetchAllUsers(): Promise<OrbytUser[]> {
  const [{ data: users }, skills, members, avgRatings, cc] = await Promise.all([
    supabase.from("users").select("*"),
    loadAllSkillsByUser(),
    loadProjectMembers(),
    loadAverageRatings(),
    loadConnectionCounts(),
  ]);
  return (users ?? []).map((u) =>
    rowToUser(
      u,
      skills.get(u.user_id) ?? [],
      members.byUser.get(u.user_id) ?? [],
      cc.get(u.user_id) ?? 0,
      avgRatings.get(u.user_id) ?? 0,
    ),
  );
}

export async function fetchUser(id: number): Promise<OrbytUser | null> {
  const { data: row } = await supabase.from("users").select("*").eq("user_id", id).maybeSingle();
  if (!row) return null;
  const [{ data: sk }, { data: pm }, connectionCounts, { data: avg }] = await Promise.all([
    supabase.from("user_skills").select("skills(skill_name)").eq("user_id", id),
    supabase.from("project_members").select("project_id").eq("user_id", id),
    loadConnectionCounts(),
    supabase.from("v_user_avg_rating").select("avg_overall").eq("user_id", id).maybeSingle(),
  ]);
  const skillNames = (sk ?? [])
    .map((s) => (s as unknown as { skills: { skill_name: string } | null }).skills?.skill_name)
    .filter((n): n is string => !!n);
  return rowToUser(
    row,
    skillNames,
    (pm ?? []).map((p) => p.project_id),
    connectionCounts.get(id) ?? 0,
    Number(avg?.avg_overall) || 0,
  );
}

export async function fetchProject(projectId: number): Promise<OrbytProject | null> {
  const [{ data: row }, { data: memberRows }, { data: skillRows }] = await Promise.all([
    supabase.from("projects").select("*").eq("project_id", projectId).maybeSingle(),
    supabase.from("project_members").select("user_id").eq("project_id", projectId),
    supabase
      .from("project_skills")
      .select("skill_type, skills(skill_name)")
      .eq("project_id", projectId),
  ]);
  if (!row) return null;

  const have: string[] = [];
  const need: { skill: string }[] = [];
  for (const r of skillRows ?? []) {
    const name = (r as unknown as { skills: { skill_name: string } | null }).skills?.skill_name;
    if (!name) continue;
    if (r.skill_type === "have") have.push(name);
    else need.push({ skill: name });
  }

  return rowToProject(
    row,
    have,
    need,
    (memberRows ?? []).map((m) => m.user_id),
  );
}

export async function fetchAllProjects(): Promise<OrbytProject[]> {
  const [{ data: rows }, members, ps] = await Promise.all([
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    loadProjectMembers(),
    loadProjectSkills(),
  ]);
  return (rows ?? []).map((r) =>
    rowToProject(
      r,
      ps.have.get(r.project_id) ?? [],
      ps.need.get(r.project_id) ?? [],
      members.byProject.get(r.project_id) ?? [],
    ),
  );
}

export async function fetchProjectsForUser(userId: number): Promise<OrbytProject[]> {
  const { data: pmRows } = await supabase
    .from("project_members")
    .select("project_id")
    .eq("user_id", userId);
  const memberProjectIds = (pmRows ?? []).map((r) => r.project_id);
  const { data: rows } = await supabase
    .from("projects")
    .select("*")
    .or(
      `captain_id.eq.${userId}${memberProjectIds.length ? `,project_id.in.(${memberProjectIds.join(",")})` : ""}`,
    )
    .order("created_at", { ascending: false });
  if (!rows?.length) return [];
  const ids = rows.map((r) => r.project_id);
  const [{ data: psRows }, { data: members }] = await Promise.all([
    supabase
      .from("project_skills")
      .select("project_id, skill_type, skills(skill_name)")
      .in("project_id", ids),
    supabase.from("project_members").select("project_id, user_id").in("project_id", ids),
  ]);
  const haveMap = new Map<number, string[]>();
  const needMap = new Map<number, { skill: string }[]>();
  for (const r of psRows ?? []) {
    const name = (r as unknown as { skills: { skill_name: string } | null }).skills?.skill_name;
    if (!name) continue;
    if (r.skill_type === "have") {
      const a = haveMap.get(r.project_id) ?? [];
      a.push(name);
      haveMap.set(r.project_id, a);
    } else {
      const a = needMap.get(r.project_id) ?? [];
      a.push({ skill: name });
      needMap.set(r.project_id, a);
    }
  }
  const memMap = new Map<number, number[]>();
  for (const r of members ?? []) {
    const a = memMap.get(r.project_id) ?? [];
    a.push(r.user_id);
    memMap.set(r.project_id, a);
  }
  return rows.map((r) =>
    rowToProject(
      r,
      haveMap.get(r.project_id) ?? [],
      needMap.get(r.project_id) ?? [],
      memMap.get(r.project_id) ?? [],
    ),
  );
}

export async function fetchConnectionsForUser(userId: number): Promise<OrbytUser[]> {
  const [{ data: asSender }, { data: asReceiver }] = await Promise.all([
    supabase
      .from("connections")
      .select("receiver_id")
      .eq("status", "accepted")
      .eq("sender_id", userId),
    supabase
      .from("connections")
      .select("sender_id")
      .eq("status", "accepted")
      .eq("receiver_id", userId),
  ]);
  const otherIds = [
    ...(asSender ?? []).map((c) => c.receiver_id),
    ...(asReceiver ?? []).map((c) => c.sender_id),
  ];
  if (!otherIds.length) return [];
  const [{ data: users }, skills, members, avgRatings, cc] = await Promise.all([
    supabase.from("users").select("*").in("user_id", otherIds),
    loadAllSkillsByUser(),
    loadProjectMembers(),
    loadAverageRatings(),
    loadConnectionCounts(),
  ]);
  return (users ?? []).map((u) =>
    rowToUser(
      u,
      skills.get(u.user_id) ?? [],
      members.byUser.get(u.user_id) ?? [],
      cc.get(u.user_id) ?? 0,
      avgRatings.get(u.user_id) ?? 0,
    ),
  );
}

export async function fetchPendingRequests(toUserId: number): Promise<OrbytPendingRequest[]> {
  const { data: reqs } = await supabase
    .from("connections")
    .select("*")
    .eq("receiver_id", toUserId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (!reqs?.length) return [];
  const userIds = [...new Set(reqs.map((r) => r.sender_id))];
  const projectIds = reqs.map((r) => r.project_id).filter((id): id is number => id != null);
  const [{ data: users }, { data: projs }, skills, members, avgRatings, cc] = await Promise.all([
    supabase.from("users").select("*").in("user_id", userIds),
    projectIds.length
      ? supabase.from("projects").select("project_id, title").in("project_id", projectIds)
      : Promise.resolve({ data: [] as { project_id: number; title: string }[] }),
    loadAllSkillsByUser(),
    loadProjectMembers(),
    loadAverageRatings(),
    loadConnectionCounts(),
  ]);
  const userMap = new Map((users ?? []).map((u) => [u.user_id, u]));
  const projMap = new Map((projs ?? []).map((p) => [p.project_id, p.title]));
  return reqs.map((r) => {
    const u = userMap.get(r.sender_id)!;
    return {
      id: r.connection_id,
      fromUser: rowToUser(
        u,
        skills.get(u.user_id) ?? [],
        members.byUser.get(u.user_id) ?? [],
        cc.get(u.user_id) ?? 0,
        avgRatings.get(u.user_id) ?? 0,
      ),
      projectId: r.project_id,
      projectName: r.project_id ? (projMap.get(r.project_id) ?? null) : null,
      message: r.message,
      createdAt: relativeTime(r.created_at),
    };
  });
}

export async function fetchRatingsForUser(userId: number): Promise<OrbytRating[]> {
  const { data } = await supabase
    .from("ratings")
    .select("*")
    .eq("rated_user_id", userId)
    .order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({
    id: r.rating_id,
    fromUserId: r.rater_id,
    toUserId: r.rated_user_id,
    projectId: r.project_id,
    overallScore: r.overall_stars,
    communication: r.communication,
    timeliness: r.punctuality,
    technicalSkill: r.technical_skill,
    teamwork: r.teamwork,
    comment: r.comment,
    createdAt: relativeTime(r.created_at),
  }));
}

export async function fetchFriendsForUser(userId: number): Promise<OrbytUser[]> {
  const [{ data: asFirst }, { data: asSecond }] = await Promise.all([
    supabase.from("v_friends").select("user_id_2").eq("user_id_1", userId),
    supabase.from("v_friends").select("user_id_1").eq("user_id_2", userId),
  ]);

  const friendIds = [
    ...(asFirst ?? []).map((f) => f.user_id_2),
    ...(asSecond ?? []).map((f) => f.user_id_1),
  ];
  if (friendIds.length === 0) return [];

  const [{ data: users }, skills, avgRatings] = await Promise.all([
    supabase.from("users").select("*").in("user_id", friendIds),
    loadAllSkillsByUser(),
    loadAverageRatings(),
  ]);

  return (users ?? []).map((u) =>
    rowToUser(u, skills.get(u.user_id) ?? [], [], 0, avgRatings.get(u.user_id) ?? 0),
  );
}

// ---------- Mutations ----------

export async function createProjectWithSkills(args: {
  captainId: number;
  name: string;
  description: string;
  projectLink?: string;
  have: string[];
  need: { skill: string }[];
}): Promise<number> {
  const { data: proj, error } = await supabase
    .from("projects")
    .insert({
      captain_id: args.captainId,
      title: args.name,
      description: args.description,
      link: args.projectLink ?? null,
    })
    .select()
    .single();
  if (error || !proj) throw error;

  const skillNames = [...new Set([...args.have, ...args.need.map((n) => n.skill)])];
  const idMap = await resolveSkillIdMap(skillNames);
  const rows: { project_id: number; skill_id: number; skill_type: string }[] = [];
  for (const s of args.have) {
    const id = idMap.get(s);
    if (id) rows.push({ project_id: proj.project_id, skill_id: id, skill_type: "have" });
  }
  for (const n of args.need) {
    const id = idMap.get(n.skill);
    if (id) rows.push({ project_id: proj.project_id, skill_id: id, skill_type: "need" });
  }
  if (rows.length) await supabase.from("project_skills").insert(rows);

  // No manual project_members insert: trg_projects_add_captain adds the captain.
  return proj.project_id;
}

export async function updateProject(
  id: number,
  args: {
    name: string;
    description: string;
    projectLink?: string;
    have: string[];
    need: { skill: string }[];
  },
) {
  await supabase
    .from("projects")
    .update({
      title: args.name,
      description: args.description,
      link: args.projectLink ?? null,
    })
    .eq("project_id", id);
  await supabase.from("project_skills").delete().eq("project_id", id);
  const skillNames = [...new Set([...args.have, ...args.need.map((n) => n.skill)])];
  const idMap = await resolveSkillIdMap(skillNames);
  const rows: { project_id: number; skill_id: number; skill_type: string }[] = [];
  for (const s of args.have) {
    const sid = idMap.get(s);
    if (sid) rows.push({ project_id: id, skill_id: sid, skill_type: "have" });
  }
  for (const n of args.need) {
    const sid = idMap.get(n.skill);
    if (sid) rows.push({ project_id: id, skill_id: sid, skill_type: "need" });
  }
  if (rows.length) await supabase.from("project_skills").insert(rows);
}

export async function deleteProject(id: number) {
  await supabase.from("projects").delete().eq("project_id", id);
}

export async function updateUserProfile(
  id: number,
  args: {
    first_name: string;
    last_name: string;
    university: string;
    major: string;
    skills: string[];
    avatar_url?: string | null;
  },
) {
  await supabase
    .from("users")
    .update({
      first_name: args.first_name,
      last_name: args.last_name,
      university: args.university,
      major: args.major,
      avatar_url: args.avatar_url,
    })
    .eq("user_id", id);
  await setUserSkills(id, args.skills);
}

export async function setUserSkills(userId: number, skills: string[]) {
  await supabase.from("user_skills").delete().eq("user_id", userId);
  if (!skills.length) return;
  const idMap = await resolveSkillIdMap(skills);
  const rows = skills
    .map((s) => idMap.get(s))
    .filter((id): id is number => id != null)
    .map((skill_id) => ({ user_id: userId, skill_id }));
  if (rows.length) await supabase.from("user_skills").insert(rows);
}

export async function sendConnectionRequest(args: {
  fromUserId: number;
  toUserId: number;
  projectId?: number | null;
  message?: string;
}) {
  const { error } = await supabase.from("connections").insert({
    sender_id: args.fromUserId,
    receiver_id: args.toUserId,
    project_id: args.projectId ?? null,
    message: args.message ?? null,
  });
  if (error) throw error;
}

export async function acceptConnectionRequest(connectionId: number) {
  const { error } = await supabase
    .from("connections")
    .update({ status: "accepted" })
    .eq("connection_id", connectionId);
  if (error) throw error;
}

export async function rejectConnectionRequest(connectionId: number) {
  const { error } = await supabase
    .from("connections")
    .update({ status: "rejected" })
    .eq("connection_id", connectionId);
  if (error) throw error;
}

export async function submitRating(args: {
  fromUserId: number;
  toUserId: number;
  projectId: number;
  overall: number;
  communication: number;
  timeliness: number;
  technicalSkill: number;
  teamwork: number;
  comment: string;
}) {
  const { error } = await supabase.from("ratings").insert({
    rater_id: args.fromUserId,
    rated_user_id: args.toUserId,
    project_id: args.projectId,
    overall_stars: args.overall,
    communication: args.communication,
    punctuality: args.timeliness,
    technical_skill: args.technicalSkill,
    teamwork: args.teamwork,
    comment: args.comment,
  });
  if (error) {
    if (error.message?.includes("Rating rejected")) {
      throw new Error("You need an accepted connection with this person before you can rate them.");
    }
    throw error;
  }
}

export async function updateProjectStatus(
  projectId: number,
  status: "looking_for_team" | "in_progress" | "done",
) {
  const { error } = await supabase.from("projects").update({ status }).eq("project_id", projectId);
  if (error) throw error;
}

export async function submitProjectReview(
  projectId: number,
  reviewerId: number,
  stars: number,
  comment?: string,
) {
  const { error } = await supabase.from("project_reviews").insert({
    project_id: projectId,
    reviewer_id: reviewerId,
    stars,
    comment: comment?.trim() || null,
  });
  if (error) throw error;
}

export async function fetchProjectReviews(projectId: number): Promise<OrbytProjectReview[]> {
  const { data } = await supabase
    .from("project_reviews")
    .select("*, users!fk_project_reviews_user(first_name, last_name)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((r) => ({
    id: r.review_id,
    projectId: r.project_id,
    reviewerId: r.reviewer_id,
    reviewerName: `${r.users.first_name} ${r.users.last_name}`,
    stars: r.stars,
    comment: r.comment,
    createdAt: relativeTime(r.created_at),
  }));
}

export async function fetchCompletedProjects(): Promise<OrbytShowcaseProject[]> {
  const { data } = await supabase
    .from("v_showcase")
    .select("*")
    .order("project_id", { ascending: false });
  return (data ?? []).map((r) => ({
    id: r.project_id,
    title: r.title,
    description: r.description,
    link: r.link ?? undefined,
    captainName: r.captain_name,
    teamMembersText: r.team_members ?? "",
    skillsText: r.skills ?? "",
    avgReview: r.avg_review != null ? Number(r.avg_review) : null,
  }));
}

// ---------- Matching (v_match_scores - no JS-side scoring any more) ----------

export async function fetchProjectMatchScores(userId: number): Promise<Map<number, number>> {
  const { data } = await supabase
    .from("v_match_scores")
    .select("project_id, match_score")
    .eq("user_id", userId);
  return new Map((data ?? []).map((r) => [r.project_id, Number(r.match_score) || 0]));
}

// ---------- Tasks ----------

export interface OrbytTask {
  id: number;
  projectId: number;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high";
  assigneeId: number | null;
  createdBy: number | null;
  dueDate: string | null;
  position: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrbytTaskActivity {
  id: number;
  projectId: number;
  taskId: number;
  taskTitle: string;
  actorName: string;
  action: "created" | "status_changed" | "assigned" | "deleted";
  fromValue: string | null;
  toValue: string | null;
  createdAt: string;
}

export interface OrbytProjectMember {
  id: number;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  role: string;
}

function rowToTask(row: {
  task_id: number;
  project_id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assignee_id: number | null;
  created_by: number | null;
  due_date: string | null;
  position: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}): OrbytTask {
  return {
    id: row.task_id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    status: row.status as OrbytTask["status"],
    priority: row.priority as OrbytTask["priority"],
    assigneeId: row.assignee_id,
    createdBy: row.created_by,
    dueDate: row.due_date,
    position: row.position,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchProjectTasks(projectId: number): Promise<OrbytTask[]> {
  const { data } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("position", { ascending: true });
  return (data ?? []).map(rowToTask);
}

export async function fetchProjectMembers(projectId: number): Promise<OrbytProjectMember[]> {
  const { data } = await supabase
    .from("project_members")
    .select(
      "member_role, users!fk_project_members_user(user_id, first_name, last_name, avatar_url)",
    )
    .eq("project_id", projectId);

  return (data ?? [])
    .map((r) => {
      const u = (
        r as unknown as {
          users: {
            user_id: number;
            first_name: string;
            last_name: string;
            avatar_url: string | null;
          } | null;
        }
      ).users;
      if (!u) return null;
      const member: OrbytProjectMember = {
        id: u.user_id,
        firstName: u.first_name,
        lastName: u.last_name,
        avatarUrl: u.avatar_url ?? undefined,
        role: r.member_role,
      };
      return member;
    })
    .filter((m): m is OrbytProjectMember => m !== null);
}

export async function fetchProjectActivity(projectId: number): Promise<OrbytTaskActivity[]> {
  const { data } = await supabase
    .from("task_activity")
    .select("*, users!fk_task_activity_actor(first_name, last_name)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((r) => {
    const actor = (r as unknown as { users: { first_name: string; last_name: string } | null })
      .users;
    return {
      id: r.activity_id,
      projectId: r.project_id,
      taskId: r.task_id,
      taskTitle: r.task_title,
      actorName: actor ? `${actor.first_name} ${actor.last_name}` : "Someone",
      action: r.action as OrbytTaskActivity["action"],
      fromValue: r.from_value,
      toValue: r.to_value,
      createdAt: relativeTime(r.created_at),
    };
  });
}

export async function createTask(args: {
  projectId: number;
  title: string;
  createdBy: number;
  position: number;
}): Promise<OrbytTask> {
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      project_id: args.projectId,
      title: args.title,
      created_by: args.createdBy,
      position: args.position,
    })
    .select()
    .single();
  if (error || !data) throw error;
  return rowToTask(data);
}

export async function updateTask(
  taskId: number,
  updates: {
    title: string;
    description: string | null;
    priority: OrbytTask["priority"];
    assigneeId: number | null;
    dueDate: string | null;
    status: OrbytTask["status"];
  },
): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({
      title: updates.title,
      description: updates.description,
      priority: updates.priority,
      assignee_id: updates.assigneeId,
      due_date: updates.dueDate,
      status: updates.status,
    })
    .eq("task_id", taskId);
  if (error) throw error;
}

export async function moveTask(
  taskId: number,
  status: OrbytTask["status"],
  position: number,
): Promise<void> {
  const { error } = await supabase.from("tasks").update({ status, position }).eq("task_id", taskId);
  if (error) throw error;
}

export async function deleteTask(taskId: number): Promise<void> {
  const { error } = await supabase.from("tasks").delete().eq("task_id", taskId);
  if (error) throw error;
}

// Fractional indexing for drag-and-drop ordering within a column: a dropped card's
// position is the midpoint of its new neighbors, so reordering touches only the
// moved row. When repeated inserts shrink the gap below 1e-6 (float precision
// floor), renumberTaskColumn spaces that column back out in steps of 1000.
export function computeTaskPosition(
  prevPosition: number | null,
  nextPosition: number | null,
): number {
  if (prevPosition !== null && nextPosition !== null) return (prevPosition + nextPosition) / 2;
  if (prevPosition !== null) return prevPosition + 1000;
  if (nextPosition !== null) return nextPosition / 2;
  return 1000;
}

export function taskPositionGapTooSmall(
  prevPosition: number | null,
  nextPosition: number | null,
): boolean {
  if (prevPosition === null || nextPosition === null) return false;
  return nextPosition - prevPosition < 1e-6;
}

export async function renumberTaskColumn(
  projectId: number,
  status: OrbytTask["status"],
): Promise<void> {
  const { data } = await supabase
    .from("tasks")
    .select("task_id")
    .eq("project_id", projectId)
    .eq("status", status)
    .order("position", { ascending: true });

  await Promise.all(
    (data ?? []).map((row, index) =>
      supabase
        .from("tasks")
        .update({ position: (index + 1) * 1000 })
        .eq("task_id", row.task_id),
    ),
  );
}

// ---------- Admin ----------
//
// Everything below is computed client-side from the base tables (users, projects,
// project_members, project_skills, user_skills, skills, connections, ratings, tasks,
// task_activity) - no new views/functions/migrations. project_reviews and the 5
// existing milestone views (v_user_avg_rating, v_showcase, v_friends, v_match_scores,
// v_platform_stats) are deliberately not used here, even though they exist, to keep
// this surface answerable from the table list alone.
//
// There is no last-login/last-active column anywhere (not on users, not exposed from
// auth.users), so "last activity" for a USER falls back to their signup date
// (users.created_at, shown as "Joined <date>"). For a PROJECT, "last activity" is the
// most recent task_activity.created_at, falling back to projects.created_at when the
// project has no task activity yet.

export interface OrbytAdminUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string;
  university: string | null;
  major: string | null;
  role: string;
  isBlocked: boolean;
  createdAt: string;
  skills: string[];
}

export interface OrbytAdminProjectRow {
  id: number;
  title: string;
  captainId: number;
  captainName: string;
  status: "looking_for_team" | "in_progress" | "done";
  teamCount: number;
  tasksDone: number;
  tasksTotal: number;
  lastActivityAt: string;
  createdAt: string;
}

export interface OrbytAdminActivityItem {
  id: string;
  description: string;
  createdAt: string;
}

export interface OrbytAdminOverviewActivityItem extends OrbytAdminActivityItem {
  actorName: string;
  rest: string;
}

export interface OrbytAdminOverview {
  totalUsers: number;
  inProgressCount: number;
  lookingForTeamCount: number;
  pendingConnectionsCount: number;
  needsAttention: {
    staleInProgress: { count: number; names: string[] };
    stalePending: { count: number };
    staleLookingForTeam: { count: number };
  };
  byStatus: { looking: number; inProgress: number; done: number };
  skillGap: { skill: string; need: number; have: number }[];
  recentActivity: OrbytAdminOverviewActivityItem[];
}

export interface OrbytAdminProjectDetail {
  id: number;
  title: string;
  description: string;
  link: string | null;
  status: OrbytAdminProjectRow["status"];
  captainId: number;
  captainName: string;
  createdAt: string;
  lastActivityAt: string;
  skillsHave: string[];
  skillsNeed: string[];
  tasksDone: number;
  tasksInProgress: number;
  tasksTodo: number;
  tasksOverdue: number;
  team: { id: number; name: string; role: string; tasksDone: number; tasksTotal: number }[];
  activity: OrbytAdminActivityItem[];
}

export interface OrbytAdminUserDetail {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string;
  university: string | null;
  major: string | null;
  role: string;
  isBlocked: boolean;
  createdAt: string;
  averageRating: number | null;
  skills: string[];
  projects: { id: number; title: string; status: OrbytAdminProjectRow["status"]; role: string }[];
  connections: { id: number; userId: number; name: string; status: string }[];
  activity: OrbytAdminActivityItem[];
}

type AdminUserRow = Database["orbyt"]["Tables"]["users"]["Row"];
type AdminProjectRowRaw = Database["orbyt"]["Tables"]["projects"]["Row"];
type AdminMemberRow = Database["orbyt"]["Tables"]["project_members"]["Row"];
type AdminTaskRow = Database["orbyt"]["Tables"]["tasks"]["Row"];
type AdminTaskActivityRow = Database["orbyt"]["Tables"]["task_activity"]["Row"];
type AdminConnectionRow = Database["orbyt"]["Tables"]["connections"]["Row"];

async function loadAdminBaseData() {
  const [
    { data: users },
    { data: projects },
    { data: members },
    { data: projectSkills },
    { data: userSkills },
    { data: skills },
    { data: connections },
    { data: ratings },
    { data: tasks },
    { data: taskActivity },
  ] = await Promise.all([
    supabase.from("users").select("*"),
    supabase.from("projects").select("*"),
    supabase.from("project_members").select("*"),
    supabase.from("project_skills").select("*"),
    supabase.from("user_skills").select("*"),
    supabase.from("skills").select("*"),
    supabase.from("connections").select("*"),
    supabase.from("ratings").select("*"),
    supabase.from("tasks").select("*"),
    supabase.from("task_activity").select("*"),
  ]);
  return {
    users: users ?? [],
    projects: projects ?? [],
    members: members ?? [],
    projectSkills: projectSkills ?? [],
    userSkills: userSkills ?? [],
    skills: skills ?? [],
    connections: connections ?? [],
    ratings: ratings ?? [],
    tasks: tasks ?? [],
    taskActivity: taskActivity ?? [],
  };
}

const TASK_STATUS_LABEL: Record<string, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

function describeTaskActivity(a: AdminTaskActivityRow, nameById: Map<number, string>): string {
  const actorName = a.actor_id != null ? (nameById.get(a.actor_id) ?? "Someone") : "Someone";
  switch (a.action) {
    case "created":
      return `${actorName} created “${a.task_title}”`;
    case "status_changed":
      return `${actorName} moved “${a.task_title}” to ${TASK_STATUS_LABEL[a.to_value ?? ""] ?? a.to_value}`;
    case "assigned":
      return a.to_value
        ? `${actorName} assigned “${a.task_title}” to ${a.to_value}`
        : `${actorName} unassigned “${a.task_title}”`;
    case "deleted":
      return `${actorName} deleted “${a.task_title}”`;
    default:
      return `${actorName} updated “${a.task_title}”`;
  }
}

function lastActivityByProjectMap(taskActivity: AdminTaskActivityRow[]): Map<number, string> {
  const map = new Map<number, string>();
  for (const a of taskActivity) {
    const cur = map.get(a.project_id);
    if (!cur || a.created_at > cur) map.set(a.project_id, a.created_at);
  }
  return map;
}

function isTaskOverdue(t: AdminTaskRow): boolean {
  return t.due_date != null && t.status !== "done" && new Date(t.due_date).getTime() < Date.now();
}

export async function setUserBlocked(userId: number, isBlocked: boolean) {
  const { error } = await supabase
    .from("users")
    .update({ is_blocked: isBlocked })
    .eq("user_id", userId);
  if (error) throw error;
}

export async function fetchAdminUsers(): Promise<OrbytAdminUser[]> {
  const { users, userSkills, skills } = await loadAdminBaseData();
  const skillNameById = new Map(skills.map((s) => [s.skill_id, s.skill_name]));
  const skillsByUser = new Map<number, string[]>();
  for (const us of userSkills) {
    const name = skillNameById.get(us.skill_id);
    if (!name) continue;
    const arr = skillsByUser.get(us.user_id) ?? [];
    arr.push(name);
    skillsByUser.set(us.user_id, arr);
  }
  return users.map((u: AdminUserRow) => ({
    id: u.user_id,
    firstName: u.first_name,
    lastName: u.last_name,
    email: u.email,
    avatarUrl: u.avatar_url ?? undefined,
    university: u.university,
    major: u.major,
    role: u.role,
    isBlocked: u.is_blocked,
    createdAt: u.created_at,
    skills: skillsByUser.get(u.user_id) ?? [],
  }));
}

export async function fetchAdminProjects(): Promise<OrbytAdminProjectRow[]> {
  const { users, projects, members, tasks, taskActivity } = await loadAdminBaseData();
  const nameById = new Map(users.map((u) => [u.user_id, `${u.first_name} ${u.last_name}`]));
  const teamCountByProject = new Map<number, number>();
  for (const m of members) {
    teamCountByProject.set(m.project_id, (teamCountByProject.get(m.project_id) ?? 0) + 1);
  }
  const tasksByProject = new Map<number, { done: number; total: number }>();
  for (const t of tasks) {
    const cur = tasksByProject.get(t.project_id) ?? { done: 0, total: 0 };
    cur.total += 1;
    if (t.status === "done") cur.done += 1;
    tasksByProject.set(t.project_id, cur);
  }
  const lastActivityByProject = lastActivityByProjectMap(taskActivity);

  return projects.map((p: AdminProjectRowRaw) => ({
    id: p.project_id,
    title: p.title,
    captainId: p.captain_id,
    captainName: nameById.get(p.captain_id) ?? `User #${p.captain_id}`,
    status: p.status as OrbytAdminProjectRow["status"],
    teamCount: teamCountByProject.get(p.project_id) ?? 0,
    tasksDone: tasksByProject.get(p.project_id)?.done ?? 0,
    tasksTotal: tasksByProject.get(p.project_id)?.total ?? 0,
    lastActivityAt: lastActivityByProject.get(p.project_id) ?? p.created_at,
    createdAt: p.created_at,
  }));
}

export async function fetchAdminOverview(): Promise<OrbytAdminOverview> {
  const {
    users,
    projects,
    members,
    projectSkills,
    userSkills,
    skills,
    connections,
    ratings,
    taskActivity,
  } = await loadAdminBaseData();

  const inProgress = projects.filter((p) => p.status === "in_progress");
  const lookingForTeam = projects.filter((p) => p.status === "looking_for_team");
  const done = projects.filter((p) => p.status === "done");
  const pendingConnections = connections.filter((c) => c.status === "pending");

  const lastActivityByProject = lastActivityByProjectMap(taskActivity);
  const lastActivityFor = (p: AdminProjectRowRaw) =>
    lastActivityByProject.get(p.project_id) ?? p.created_at;

  const staleInProgress = inProgress.filter((p) => daysSince(lastActivityFor(p)) >= 14);

  const stalePending = pendingConnections.filter((c) => daysSince(c.created_at) >= 7);

  const lastJoinByProject = new Map<number, string>();
  for (const m of members) {
    const cur = lastJoinByProject.get(m.project_id);
    if (!cur || m.joined_at > cur) lastJoinByProject.set(m.project_id, m.joined_at);
  }
  const staleLookingForTeam = lookingForTeam.filter((p) => {
    const lastJoin = lastJoinByProject.get(p.project_id);
    return lastJoin != null && daysSince(lastJoin) >= 7;
  });

  const skillNameById = new Map(skills.map((s) => [s.skill_id, s.skill_name]));
  const needCountBySkill = new Map<number, number>();
  for (const ps of projectSkills) {
    if (ps.skill_type !== "need") continue;
    needCountBySkill.set(ps.skill_id, (needCountBySkill.get(ps.skill_id) ?? 0) + 1);
  }
  const haveCountBySkill = new Map<number, number>();
  for (const us of userSkills) {
    haveCountBySkill.set(us.skill_id, (haveCountBySkill.get(us.skill_id) ?? 0) + 1);
  }
  const skillGap = Array.from(needCountBySkill.entries())
    .map(([skillId, need]) => ({
      skill: skillNameById.get(skillId) ?? `Skill #${skillId}`,
      need,
      have: haveCountBySkill.get(skillId) ?? 0,
    }))
    .filter((s) => s.need > s.have)
    .sort((a, b) => b.need - b.have - (a.need - a.have))
    .slice(0, 3);

  const nameById = new Map(users.map((u) => [u.user_id, `${u.first_name} ${u.last_name}`]));
  const projectTitleById = new Map(projects.map((p) => [p.project_id, p.title]));

  const items: { actorName: string; rest: string; createdAt: string }[] = [];
  for (const p of projects) {
    items.push({
      actorName: nameById.get(p.captain_id) ?? "Someone",
      rest: `created project ${p.title}`,
      createdAt: p.created_at,
    });
  }
  for (const a of taskActivity) {
    if (a.action !== "status_changed" || a.to_value !== "done") continue;
    items.push({
      actorName: (a.actor_id != null ? nameById.get(a.actor_id) : null) ?? "Someone",
      rest: `completed a task in ${projectTitleById.get(a.project_id) ?? "a project"}`,
      createdAt: a.created_at,
    });
  }
  for (const r of ratings) {
    items.push({
      actorName: nameById.get(r.rater_id) ?? "Someone",
      rest: `rated ${nameById.get(r.rated_user_id) ?? "someone"} in ${projectTitleById.get(r.project_id) ?? "a project"}`,
      createdAt: r.created_at,
    });
  }
  for (const c of connections) {
    items.push({
      actorName: nameById.get(c.sender_id) ?? "Someone",
      rest: `sent a connection request to ${nameById.get(c.receiver_id) ?? "someone"}`,
      createdAt: c.created_at,
    });
  }
  for (const m of members) {
    if (m.member_role === "captain") continue;
    items.push({
      actorName: nameById.get(m.user_id) ?? "Someone",
      rest: `joined ${projectTitleById.get(m.project_id) ?? "a project"}`,
      createdAt: m.joined_at,
    });
  }
  items.sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));

  return {
    totalUsers: users.length,
    inProgressCount: inProgress.length,
    lookingForTeamCount: lookingForTeam.length,
    pendingConnectionsCount: pendingConnections.length,
    needsAttention: {
      staleInProgress: {
        count: staleInProgress.length,
        names: staleInProgress.map((p) => p.title),
      },
      stalePending: { count: stalePending.length },
      staleLookingForTeam: { count: staleLookingForTeam.length },
    },
    byStatus: { looking: lookingForTeam.length, inProgress: inProgress.length, done: done.length },
    skillGap,
    recentActivity: items.slice(0, 4).map((it, i) => ({
      id: String(i),
      description: `${it.actorName} ${it.rest}`,
      ...it,
    })),
  };
}

export async function fetchAdminProjectDetail(
  projectId: number,
): Promise<OrbytAdminProjectDetail | null> {
  const { users, projects, members, projectSkills, skills, tasks, taskActivity } =
    await loadAdminBaseData();
  const project = projects.find((p) => p.project_id === projectId);
  if (!project) return null;

  const nameById = new Map(users.map((u) => [u.user_id, `${u.first_name} ${u.last_name}`]));
  const skillNameById = new Map(skills.map((s) => [s.skill_id, s.skill_name]));

  const have = projectSkills
    .filter((ps) => ps.project_id === projectId && ps.skill_type === "have")
    .map((ps) => skillNameById.get(ps.skill_id))
    .filter((n): n is string => !!n);
  const need = projectSkills
    .filter((ps) => ps.project_id === projectId && ps.skill_type === "need")
    .map((ps) => skillNameById.get(ps.skill_id))
    .filter((n): n is string => !!n);

  const projectTasks = tasks.filter((t: AdminTaskRow) => t.project_id === projectId);

  const projectActivity = taskActivity
    .filter((a: AdminTaskActivityRow) => a.project_id === projectId)
    .sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
  const lastActivityAt = projectActivity[0]?.created_at ?? project.created_at;

  const tasksDoneByUser = new Map<number, number>();
  const tasksTotalByUser = new Map<number, number>();
  for (const t of projectTasks) {
    if (t.assignee_id == null) continue;
    tasksTotalByUser.set(t.assignee_id, (tasksTotalByUser.get(t.assignee_id) ?? 0) + 1);
    if (t.status === "done")
      tasksDoneByUser.set(t.assignee_id, (tasksDoneByUser.get(t.assignee_id) ?? 0) + 1);
  }

  const team = members
    .filter((m: AdminMemberRow) => m.project_id === projectId)
    .map((m) => ({
      id: m.user_id,
      name: nameById.get(m.user_id) ?? `User #${m.user_id}`,
      role: m.member_role,
      tasksDone: tasksDoneByUser.get(m.user_id) ?? 0,
      tasksTotal: tasksTotalByUser.get(m.user_id) ?? 0,
    }));

  const activity = projectActivity.slice(0, 20).map((a) => ({
    id: String(a.activity_id),
    description: describeTaskActivity(a, nameById),
    createdAt: a.created_at,
  }));

  return {
    id: project.project_id,
    title: project.title,
    description: project.description,
    link: project.link,
    status: project.status as OrbytAdminProjectRow["status"],
    captainId: project.captain_id,
    captainName: nameById.get(project.captain_id) ?? `User #${project.captain_id}`,
    createdAt: project.created_at,
    lastActivityAt,
    skillsHave: have,
    skillsNeed: need,
    tasksDone: projectTasks.filter((t) => t.status === "done").length,
    tasksInProgress: projectTasks.filter((t) => t.status === "in_progress").length,
    tasksTodo: projectTasks.filter((t) => t.status === "todo").length,
    tasksOverdue: projectTasks.filter(isTaskOverdue).length,
    team,
    activity,
  };
}

export async function fetchAdminUserDetail(userId: number): Promise<OrbytAdminUserDetail | null> {
  const { users, projects, members, userSkills, skills, connections, ratings, taskActivity } =
    await loadAdminBaseData();
  const user = users.find((u) => u.user_id === userId);
  if (!user) return null;

  const nameById = new Map(users.map((u) => [u.user_id, `${u.first_name} ${u.last_name}`]));
  const skillNameById = new Map(skills.map((s) => [s.skill_id, s.skill_name]));
  const projectById = new Map(projects.map((p) => [p.project_id, p]));

  const userSkillNames = userSkills
    .filter((us) => us.user_id === userId)
    .map((us) => skillNameById.get(us.skill_id))
    .filter((n): n is string => !!n);

  const myMemberships = members.filter((m: AdminMemberRow) => m.user_id === userId);
  const projectsList = myMemberships
    .map((m) => {
      const p = projectById.get(m.project_id);
      return p
        ? {
            id: p.project_id,
            title: p.title,
            status: p.status as OrbytAdminProjectRow["status"],
            role: m.member_role,
          }
        : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const myRatings = ratings.filter((r) => r.rated_user_id === userId);
  const averageRating =
    myRatings.length > 0
      ? Number((myRatings.reduce((s, r) => s + r.overall_stars, 0) / myRatings.length).toFixed(2))
      : null;

  const myConnections = connections.filter(
    (c: AdminConnectionRow) => c.sender_id === userId || c.receiver_id === userId,
  );
  const connectionsList = myConnections.map((c) => {
    const otherId = c.sender_id === userId ? c.receiver_id : c.sender_id;
    return {
      id: c.connection_id,
      userId: otherId,
      name: nameById.get(otherId) ?? `User #${otherId}`,
      status: c.status,
    };
  });

  const items: { description: string; createdAt: string }[] = [];
  for (const a of taskActivity) {
    if (a.actor_id !== userId) continue;
    const projectTitle = projectById.get(a.project_id)?.title ?? "a project";
    if (a.action === "status_changed" && a.to_value === "done") {
      items.push({ description: `Completed a task in ${projectTitle}`, createdAt: a.created_at });
    } else if (a.action === "assigned") {
      items.push({
        description: `Was assigned a task in ${projectTitle}`,
        createdAt: a.created_at,
      });
    }
  }
  for (const c of myConnections) {
    if (c.status !== "accepted") continue;
    const otherId = c.sender_id === userId ? c.receiver_id : c.sender_id;
    items.push({
      description: `Accepted a connection with ${nameById.get(otherId) ?? "someone"}`,
      createdAt: c.responded_at ?? c.created_at,
    });
  }
  for (const m of myMemberships) {
    if (m.member_role === "captain") continue;
    items.push({
      description: `Joined ${projectById.get(m.project_id)?.title ?? "a project"}`,
      createdAt: m.joined_at,
    });
  }
  items.push({ description: "Joined Orbyt", createdAt: user.created_at });
  items.sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));

  return {
    id: user.user_id,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    avatarUrl: user.avatar_url ?? undefined,
    university: user.university,
    major: user.major,
    role: user.role,
    isBlocked: user.is_blocked,
    createdAt: user.created_at,
    averageRating,
    skills: userSkillNames,
    projects: projectsList,
    connections: connectionsList,
    activity: items.slice(0, 10).map((it, i) => ({ id: String(i), ...it })),
  };
}
