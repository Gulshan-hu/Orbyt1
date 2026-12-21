import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Navbar } from "./Navbar";
import { Avatar } from "./Avatar";
import { useAuth } from "@/lib/auth";
import { useSidebarCollapsed } from "@/lib/sidebar";
import { supabase } from "@/integrations/supabase/client";

const NAV: {
  to: "/dashboard" | "/profile/me" | "/connections" | "/admin";
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}[] = [
  {
    to: "/dashboard",
    label: "Discover",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M14.5 9.5L12.6 12.6 9.5 14.5l1.9-3.1 3.1-1.9z" />
      </>
    ),
  },
  {
    to: "/profile/me",
    label: "My Profile",
    icon: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0" />,
  },
  {
    to: "/connections",
    label: "Connections",
    icon: (
      <path d="M8 11a4 4 0 100-8 4 4 0 000 8zm8 0a4 4 0 100-8 4 4 0 000 8zM2 21a6 6 0 0112 0M14 21a6 6 0 0110-4" />
    ),
  },
  {
    to: "/admin",
    label: "Admin",
    icon: <path d="M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-4z" />,
    adminOnly: true,
  },
];

const LOGOUT_ICON = <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />;

function NavIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function Tooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-[999px] bg-[#1A1A1A] border border-[#2A2A2A] px-3.5 py-1.5 text-[13px] text-white font-[Proza_Libre] opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-[opacity,transform] duration-150 z-20"
    >
      {label}
    </span>
  );
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { collapsed, toggle } = useSidebarCollapsed();
  const { user, profile } = useAuth();

  if (!user || !profile) return null;

  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const major = profile.major || "";
  const avatarUrl = profile.avatarUrl;
  const visibleNav = NAV.filter((n) => !n.adminOnly || profile.role === "admin");

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  function renderNavItem(n: (typeof NAV)[number], isCollapsed: boolean) {
    const active =
      n.to === "/admin"
        ? path.startsWith("/admin")
        : path === n.to || (n.to === "/profile/me" && path.startsWith("/profile/"));
    return (
      <Link
        key={n.to}
        to={n.to}
        onClick={() => setDrawerOpen(false)}
        aria-label={n.label}
        className={`group relative flex items-center font-[Proza_Libre] transition ${
          isCollapsed
            ? `w-12 h-12 justify-center rounded-[16px] ${active ? "bg-[#141414] text-white" : "text-[#A1A1A1] hover:bg-[#141414] hover:text-white"}`
            : `gap-3 px-3.5 py-[11px] rounded-[16px] text-[14px] ${active ? "bg-[#141414] text-white" : "text-[#A1A1A1] hover:bg-[#141414] hover:text-white"}`
        }`}
      >
        <NavIcon>{n.icon}</NavIcon>
        {isCollapsed ? <Tooltip label={n.label} /> : <span>{n.label}</span>}
      </Link>
    );
  }

  function sidebarContent(isCollapsed: boolean) {
    return (
      <>
        <div className={`flex items-center p-5 ${isCollapsed ? "justify-center" : "gap-3"}`}>
          <Avatar name={fullName} size={44} avatarUrl={avatarUrl} />
          {!isCollapsed && (
            <div className="min-w-0">
              <div className="text-white text-[13px] font-[Unbounded] truncate">{fullName}</div>
              <div className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] truncate">{major}</div>
            </div>
          )}
        </div>
        <nav className={`flex flex-col gap-1 flex-1 ${isCollapsed ? "px-3 items-center" : "px-3"}`}>
          {visibleNav.map((n) => renderNavItem(n, isCollapsed))}
        </nav>
        <button
          onClick={handleLogout}
          aria-label="Log Out"
          className={`group relative flex items-center text-[#A1A1A1] hover:text-white font-[Proza_Libre] transition ${
            isCollapsed
              ? "w-12 h-12 justify-center rounded-[16px] hover:bg-[#141414] mx-auto mb-4"
              : "gap-3 mx-3 mb-4 px-3.5 py-[11px] rounded-[16px] text-[14px] hover:bg-[#141414]"
          }`}
        >
          <NavIcon>{LOGOUT_ICON}</NavIcon>
          {isCollapsed ? <Tooltip label="Log Out" /> : <span>Log Out</span>}
        </button>
      </>
    );
  }

  return (
    <div className="min-h-screen text-white" style={{ background: "transparent" }}>
      <Navbar sidebarCollapsed={collapsed} onToggleSidebar={toggle} />
      <div className="pt-16 flex">
        <aside
          className={`hidden md:flex fixed top-16 left-0 flex-col bg-[#0A0A0A] border-r border-[#2A2A2A] h-[calc(100vh-64px)] overflow-y-auto overflow-x-hidden transition-[width] duration-[180ms] ease-out motion-reduce:transition-none ${
            collapsed ? "w-[76px]" : "w-[270px]"
          }`}
        >
          {sidebarContent(collapsed)}
        </aside>

        {drawerOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-black/60" onClick={() => setDrawerOpen(false)} />
            <aside className="fixed top-16 left-0 z-50 md:hidden flex flex-col w-[270px] bg-[#0A0A0A] border-r border-[#2A2A2A] h-[calc(100vh-64px)] overflow-y-auto">
              {sidebarContent(false)}
            </aside>
          </>
        )}

        <main
          className={`flex-1 min-w-0 px-10 py-6 md:py-8 min-h-[calc(100vh-64px)] transition-[margin-left] duration-[180ms] ease-out motion-reduce:transition-none ${
            collapsed ? "md:ml-[76px]" : "md:ml-[270px]"
          }`}
        >
          <button
            className="md:hidden mb-4 inline-flex items-center gap-2 text-[#A1A1A1]"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
            <span className="text-[14px]">Menu</span>
          </button>
          <div className="w-full mx-auto min-[1900px]:max-w-[1900px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
