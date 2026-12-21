"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkCoupleMembership, friendlyAuthError } from "@/lib/supabase/auth";

export type AuthStatus =
  | "unconfigured"
  | "loading"
  | "signedOut"
  | "unauthorized"
  | "member";

export interface UseAuthResult {
  status: AuthStatus;
  email: string | null;
  userId: string | null;
  /** Gallery scope (e.g. "couple" shared, or "solo-…" for a private gallery). */
  space: string | null;
  /** Explanation shown on the login card (e.g. not on the allowlist). */
  message: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const NOT_INVITED =
  "This account isn’t on the couple allowlist yet. Add it in Supabase, then try again.";

export function useAuth(): UseAuthResult {
  const [status, setStatus] = useState<AuthStatus>(
    isSupabaseConfigured ? "loading" : "unconfigured",
  );
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [space, setSpace] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const statusRef = useRef<AuthStatus>(status);

  const updateStatus = useCallback((next: AuthStatus) => {
    statusRef.current = next;
    if (mountedRef.current) setStatus(next);
  }, []);

  const resolveSession = useCallback(
    async (session: Session | null) => {
      const supabase = getSupabase();
      if (!supabase) {
        updateStatus("unconfigured");
        return;
      }

      if (!session) {
        // A non-allowlisted sign-in signs out deliberately; keep that message.
        if (statusRef.current === "unauthorized") return;
        updateStatus("signedOut");
        if (mountedRef.current) {
          setEmail(null);
          setUserId(null);
          setSpace(null);
        }
        return;
      }

      const membership = await checkCoupleMembership(supabase, session.user.id);
      if (!mountedRef.current) return;

      if (!membership.member) {
        updateStatus("unauthorized");
        setEmail(session.user.email ?? null);
        setUserId(null);
        setSpace(null);
        setMessage(membership.error ? "We couldn’t verify your invite just now. Please sign in again." : NOT_INVITED);
        await supabase.auth.signOut();
        return;
      }

      updateStatus("member");
      setEmail(session.user.email ?? null);
      setUserId(session.user.id);
      setSpace(membership.space);
      setMessage(null);
    },
    [updateStatus],
  );

  useEffect(() => {
    mountedRef.current = true;
    const supabase = getSupabase();
    if (!supabase) {
      updateStatus("unconfigured");
      return () => {
        mountedRef.current = false;
      };
    }

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        void resolveSession(data.session);
      })
      .catch((error) => {
        console.error("Session restore failed:", error);
        updateStatus("signedOut");
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        void resolveSession(null);
        return;
      }
      if (!session) return;
      // Avoid awaiting Supabase calls inside the auth callback itself.
      window.setTimeout(() => {
        void resolveSession(session);
      }, 0);
    });

    return () => {
      mountedRef.current = false;
      listener.subscription.unsubscribe();
    };
  }, [resolveSession, updateStatus]);

  const signIn = useCallback(
    async (emailInput: string, password: string): Promise<{ error: string | null }> => {
      const supabase = getSupabase();
      if (!supabase) {
        return { error: "Supabase isn’t configured for this build yet." };
      }

      setMessage(null);
      updateStatus("loading");

      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password,
      });

      if (error || !data.user) {
        updateStatus("signedOut");
        return { error: friendlyAuthError(error?.message ?? "We couldn’t sign you in.") };
      }

      const membership = await checkCoupleMembership(supabase, data.user.id);
      if (!membership.member) {
        await supabase.auth.signOut();
        const nextMessage = membership.error
          ? "We couldn’t verify your invite just now. Please try again."
          : NOT_INVITED;
        updateStatus("unauthorized");
        setMessage(nextMessage);
        setEmail(data.user.email ?? null);
        setUserId(null);
        setSpace(null);
        return { error: nextMessage };
      }

      updateStatus("member");
      setEmail(data.user.email ?? emailInput.trim());
      setUserId(data.user.id);
      setSpace(membership.space);
      setMessage(null);
      return { error: null };
    },
    [updateStatus],
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    updateStatus("signedOut");
    if (mountedRef.current) {
      setEmail(null);
      setUserId(null);
      setSpace(null);
      setMessage(null);
    }
  }, [updateStatus]);

  return { status, email, userId, space, message, signIn, signOut };
}
