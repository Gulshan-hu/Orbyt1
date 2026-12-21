import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin")({ component: AdminLayout });

function AdminLayout() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();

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

  if (!profile || profile.role !== "admin") return null;

  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}
