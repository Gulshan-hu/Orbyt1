import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ShowAllList } from "@/components/ShowAllList";
import { useNotifications, type Notification } from "@/lib/notifications";
import { useAuth } from "@/lib/auth";
import { relativeTime } from "@/lib/constants";

export const Route = createFileRoute("/notifications")({ component: NotificationsPage });

const ICON_PATHS: Record<Notification["type"], string> = {
  connection_request: "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0",
  connection_accepted: "M20 6L9 17l-5-5",
  new_member:
    "M8 11a4 4 0 100-8 4 4 0 000 8zm8 0a4 4 0 100-8 4 4 0 000 8zM2 21a6 6 0 0112 0M14 21a6 6 0 0110-4",
  status_change: "M4 20V10M12 20V4M20 20v-7",
  new_rating:
    "M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2z",
};
const FALLBACK_ICON_PATH = "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0";

function IconSvg({ path, size = 20 }: { path: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

function NotificationIcon({ type, size = 20 }: { type: Notification["type"]; size?: number }) {
  return <IconSvg path={ICON_PATHS[type] ?? FALLBACK_ICON_PATH} size={size} />;
}

function NotificationsPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { notifications, markAsRead, markAllAsRead, loading } = useNotifications();

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [user, authLoading, navigate]);

  const handleNotificationClick = async (notification: Notification) => {
    await markAsRead(notification.id);
  };

  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const readNotifications = notifications.filter((n) => n.isRead);

  return (
    <DashboardLayout>
      <div className="max-w-[800px]">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-white text-[28px] font-[Unbounded]">Notifications</h1>
          {unreadNotifications.length > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-[#A1A1A1] hover:text-white text-[14px] font-[Proza_Libre] transition"
            >
              Mark all as read
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="shimmer rounded-[16px] h-[100px]" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-12 text-center">
            <div className="flex justify-center text-[#A1A1A1] mb-4">
              <IconSvg path={FALLBACK_ICON_PATH} size={40} />
            </div>
            <h3 className="text-white text-[18px] mb-2">No notifications yet</h3>
            <p className="text-[#A1A1A1] text-[14px] font-[Proza_Libre]">
              When you get notifications, they'll show up here
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {unreadNotifications.length > 0 && (
              <div>
                <h2 className="text-white text-[16px] font-[Proza_Libre] mb-3">New</h2>
                <div className="flex flex-col gap-2">
                  {unreadNotifications.map((notification) => (
                    <button
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className="w-full text-left bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-5 hover:border-[#E2E2E2] transition"
                    >
                      <div className="flex gap-4">
                        <div className="w-9 h-9 flex-shrink-0 rounded-full bg-[#2A2A2A] text-white flex items-center justify-center">
                          <NotificationIcon type={notification.type} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-white text-[15px] font-[Proza_Libre] leading-[1.6]">
                              {notification.content}
                            </p>
                            <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
                          </div>
                          <p className="text-[#666] text-[12px] font-[Proza_Libre] mt-2">
                            {relativeTime(notification.createdAt)}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {readNotifications.length > 0 && (
              <div>
                <h2 className="text-white text-[16px] font-[Proza_Libre] mb-3">
                  Earlier {readNotifications.length}
                </h2>
                <ShowAllList
                  items={readNotifications}
                  visibleCount={8}
                  getKey={(n) => n.id}
                  listClassName="flex flex-col gap-2"
                  renderItem={(notification) => (
                    <button
                      onClick={() => handleNotificationClick(notification)}
                      className="w-full text-left bg-[#0A0A0A] border border-[#2A2A2A] rounded-[16px] p-5 hover:border-[#E2E2E2] transition"
                    >
                      <div className="flex gap-4">
                        <div className="w-9 h-9 flex-shrink-0 rounded-full bg-[#2A2A2A] text-[#A1A1A1] flex items-center justify-center opacity-50">
                          <NotificationIcon type={notification.type} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[#A1A1A1] text-[15px] font-[Proza_Libre] leading-[1.6]">
                            {notification.content}
                          </p>
                          <p className="text-[#555] text-[12px] font-[Proza_Libre] mt-2">
                            {relativeTime(notification.createdAt)}
                          </p>
                        </div>
                      </div>
                    </button>
                  )}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
