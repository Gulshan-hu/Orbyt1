import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Tag } from "@/components/Tag";
import { StatusDot } from "@/components/admin/StatusDot";
import { BlockUserModal } from "@/components/admin/BlockUserModal";
import { ShowAllList } from "@/components/ShowAllList";
import { ChevronRight } from "@/components/admin/ChevronRight";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/Toast";
import { fetchAdminUserDetail, setUserBlocked, type OrbytAdminUserDetail } from "@/lib/data";
import { formatDate, relativeTime } from "@/lib/constants";

export const Route = createFileRoute("/admin/users/$userId")({ component: AdminUserDetailPage });

function HeaderSep() {
  return <span className="w-px h-3 bg-[#2A2A2A]" aria-hidden="true" />;
}

function StarIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z" />
    </svg>
  );
}

function AdminUserDetailPage() {
  const { userId } = Route.useParams();
  const { userId: currentUserId } = useAuth();
  const { show } = useToast();
  const [user, setUser] = useState<OrbytAdminUserDetail | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);

  useEffect(() => {
    void fetchAdminUserDetail(Number(userId)).then(setUser);
  }, [userId]);

  if (!user) return <div className="text-[#8f8f8f] font-[Proza_Libre]">Loading...</div>;

  const fullName = `${user.firstName} ${user.lastName}`;
  const isSelf = currentUserId === user.id;
  const canModerate = user.role !== "admin" && !isSelf;

  const handleToggleBlocked = async () => {
    try {
      await setUserBlocked(user.id, !user.isBlocked);
      setUser({ ...user, isBlocked: !user.isBlocked });
      show(user.isBlocked ? "User unblocked." : "User blocked.");
    } catch {
      show("Could not update user.");
    } finally {
      setBlockOpen(false);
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
          search={{ tab: "users", status: undefined }}
          className="hover:text-white transition"
        >
          Users
        </Link>
        <span>/</span>
        <span className="text-white">{fullName}</span>
      </div>

      <div className="flex items-center gap-4 mb-2">
        <Avatar name={fullName} size={56} avatarUrl={user.avatarUrl} />
        <h1 className="text-white text-[26px] font-[Unbounded]">{fullName}</h1>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[#8f8f8f] text-[13px] font-[Proza_Libre] mb-10">
        <span>{user.email}</span>
        <HeaderSep />
        <span>
          {user.university || "-"}
          {user.major ? `, ${user.major}` : ""}
        </span>
        <HeaderSep />
        <span>Joined {formatDate(user.createdAt)}</span>
        {user.averageRating != null && (
          <>
            <HeaderSep />
            <span className="inline-flex items-center gap-1.5">
              <StarIcon />
              {user.averageRating.toFixed(1)} / 5
            </span>
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-10">
        <div>
          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">
            Projects {user.projects.length}
          </h2>
          {user.projects.length === 0 ? (
            <p className="text-[#8f8f8f] text-[14px] font-[Proza_Libre] mb-8">No projects yet.</p>
          ) : (
            <div className="mb-8">
              <ShowAllList
                items={user.projects}
                visibleCount={5}
                getKey={(p) => p.id}
                listClassName="flex flex-col"
                renderItem={(p) => (
                  <Link
                    to="/admin/projects/$projectId"
                    params={{ projectId: String(p.id) }}
                    className="flex items-center justify-between gap-3 py-3.5 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] hover:bg-[#141414] transition"
                  >
                    <div>
                      <div className="text-white text-[14px] font-[Proza_Libre]">{p.title}</div>
                      <div className="text-[#8f8f8f] text-[12px] font-[Proza_Libre] capitalize">
                        {p.role}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <StatusDot status={p.status} />
                      <ChevronRight />
                    </div>
                  </Link>
                )}
              />
            </div>
          )}

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">
            Connections {user.connections.length}
          </h2>
          {user.connections.length === 0 ? (
            <p className="text-[#8f8f8f] text-[14px] font-[Proza_Libre] mb-8">
              No connections yet.
            </p>
          ) : (
            <div className="mb-8">
              <ShowAllList
                items={user.connections}
                visibleCount={5}
                getKey={(c) => c.id}
                listClassName="flex flex-col"
                renderItem={(c) => (
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: String(c.userId) }}
                    className="flex items-center justify-between gap-3 py-3.5 -mx-3.5 px-3.5 rounded-[16px] border-b border-[#2A2A2A] text-[14px] font-[Proza_Libre] hover:bg-[#141414] transition"
                  >
                    <span className="text-white">{c.name}</span>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-[#8f8f8f] capitalize">{c.status}</span>
                      <ChevronRight />
                    </div>
                  </Link>
                )}
              />
            </div>
          )}

          {canModerate && (
            <div className="border border-[#3A1A1A] rounded-[16px] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-white text-[15px] font-bold font-[Proza_Libre]">
                  {user.isBlocked ? "Unblock this user" : "Block this user"}
                </div>
                <div className="text-[#8f8f8f] text-[13px] font-[Proza_Libre] mt-1">
                  {user.isBlocked
                    ? "They will be able to sign in and send requests again."
                    : "The user can no longer sign in or send requests. You can unblock them later."}
                </div>
              </div>
              <button
                onClick={() => setBlockOpen(true)}
                className="inline-flex items-center justify-center rounded-[999px] border border-[#3A1A1A] text-[#FF6B6B] text-[13px] font-[Proza_Libre] px-5 py-2.5 hover:bg-[#1A0A0A] transition"
              >
                {user.isBlocked ? "Unblock user" : "Block user"}
              </button>
            </div>
          )}
        </div>

        <div>
          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">Skills</h2>
          <div className="flex flex-wrap gap-1.5 mb-8">
            {user.skills.length === 0 ? (
              <span className="text-[#8f8f8f] text-[13px] font-[Proza_Libre]">-</span>
            ) : (
              user.skills.map((s) => (
                <Tag key={s} small static>
                  {s}
                </Tag>
              ))
            )}
          </div>

          <h2 className="text-white text-[16px] font-bold font-[Proza_Libre] mb-3">
            Activity {user.activity.length}
          </h2>
          {user.activity.length === 0 ? (
            <p className="text-[#8f8f8f] text-[13px] font-[Proza_Libre]">No activity yet.</p>
          ) : (
            <ShowAllList
              items={user.activity}
              visibleCount={8}
              getKey={(a) => a.id}
              listClassName="flex flex-col gap-4"
              renderItem={(a) => (
                <div className="flex gap-2.5 text-[13px] font-[Proza_Libre]">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#2A2A2A] flex-shrink-0 mt-1.5"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-white">{a.description}</div>
                    <div className="text-[#8f8f8f] mt-0.5">{relativeTime(a.createdAt)}</div>
                  </div>
                </div>
              )}
            />
          )}
        </div>
      </div>

      <BlockUserModal
        open={blockOpen}
        onClose={() => setBlockOpen(false)}
        userName={fullName}
        isBlocked={user.isBlocked}
        onConfirm={handleToggleBlocked}
      />
    </div>
  );
}
