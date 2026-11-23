import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/Toast";

export interface OrbytProfile {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string;
  university?: string;
  major?: string;
  role: string;
  isBlocked: boolean;
}

// Module-level cache: orbyt.users.user_id is resolved from auth_id at most once per
// session, not once per useAuth() call site.
let cachedAuthId: string | null = null;
let cachedProfile: OrbytProfile | null = null;
let inFlight: Promise<OrbytProfile | null> | null = null;
let hasShownBlockedToast = false;

function clearProfileCache() {
  cachedAuthId = null;
  cachedProfile = null;
  inFlight = null;
}

async function resolveProfile(authId: string): Promise<OrbytProfile | null> {
  if (cachedAuthId === authId && cachedProfile) return cachedProfile;
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const { data, error } = await supabase
      .from("users")
      .select(
        "user_id, first_name, last_name, email, avatar_url, university, major, role, is_blocked",
      )
      .eq("auth_id", authId)
      .maybeSingle();
    inFlight = null;
    if (error || !data) return null;
    const profile: OrbytProfile = {
      userId: data.user_id,
      firstName: data.first_name,
      lastName: data.last_name,
      email: data.email,
      avatarUrl: data.avatar_url ?? undefined,
      university: data.university ?? undefined,
      major: data.major ?? undefined,
      role: data.role,
      isBlocked: data.is_blocked,
    };
    cachedAuthId = authId;
    cachedProfile = profile;
    return profile;
  })();
  return inFlight;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<OrbytProfile | null>(cachedProfile);
  const [loading, setLoading] = useState(true);
  const { show } = useToast();

  useEffect(() => {
    let active = true;

    async function syncProfile(s: Session | null) {
      if (!s?.user) {
        clearProfileCache();
        hasShownBlockedToast = false;
        if (active) setProfile(null);
        return;
      }
      const p = await resolveProfile(s.user.id);
      if (!active) return;
      if (p?.isBlocked) {
        clearProfileCache();
        setProfile(null);
        if (!hasShownBlockedToast) {
          hasShownBlockedToast = true;
          show("Your account is blocked.");
        }
        await supabase.auth.signOut();
        return;
      }
      setProfile(p);
    }

    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setLoading(false);
      void syncProfile(s);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      void syncProfile(data.session);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [show]);

  // Call after editing the current user's own orbyt.users row (name/avatar/etc.) so
  // every useAuth() consumer picks up the change without waiting for the next auth
  // event.
  const refresh = async () => {
    if (!session?.user) return;
    clearProfileCache();
    const p = await resolveProfile(session.user.id);
    setProfile(p);
  };

  return {
    session,
    user: session?.user ?? null,
    profile,
    userId: profile?.userId ?? null,
    loading,
    refresh,
  };
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function sendSignupOtp(
  email: string,
  meta: { first_name: string; last_name: string; university: string; major: string },
) {
  return supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, data: meta },
  });
}

export async function sendLoginOtp(email: string) {
  return supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
}

export async function verifySignupOtp(email: string, token: string) {
  return supabase.auth.verifyOtp({ email, token, type: "email" });
}

export async function verifyLoginOtp(email: string, token: string) {
  return supabase.auth.verifyOtp({ email, token, type: "email" });
}

export async function requestEmailChange(newEmail: string) {
  return supabase.auth.updateUser({ email: newEmail });
}

export async function verifyEmailChangeOtp(newEmail: string, token: string) {
  return supabase.auth.verifyOtp({ email: newEmail, token, type: "email_change" });
}

export async function signInWithGoogle() {
  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/onboarding` : undefined;
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });
}

export type { User, Session };
