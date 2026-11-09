"use client";

import { authClient } from "@/lib/auth-client";

export function useAuth() {
  const { data: session, isPending } = authClient.useSession();
  async function signOut() {
    await authClient.signOut();
    window.location.assign("/login");
  }

  return {
    session,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session?.user),
    isPending,
    signOut,
  };
}
