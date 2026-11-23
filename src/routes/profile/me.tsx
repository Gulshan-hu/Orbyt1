import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/profile/me")({ component: ProfileMeRedirect });

function ProfileMeRedirect() {
  const navigate = useNavigate();
  const { user, userId, loading } = useAuth();
  useEffect(() => {
    if (!loading) {
      if (!user) navigate({ to: "/login" });
      else if (userId != null)
        navigate({ to: "/profile/$userId", params: { userId: String(userId) }, replace: true });
    }
  }, [user, userId, loading, navigate]);
  return null;
}
