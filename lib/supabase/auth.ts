import type { SupabaseClient } from "@supabase/supabase-js";

export interface MembershipResult {
  member: boolean;
  /** Gallery scope from `couple_members.space` (e.g. "couple" or "solo-…"). */
  space: string | null;
  error: string | null;
}

/**
 * Checks the explicit allowlist. RLS only lets a signed-in user read their own
 * `couple_members` row, so this cannot be used to discover other accounts.
 */
export async function checkCoupleMembership(
  supabase: SupabaseClient,
  userId: string,
): Promise<MembershipResult> {
  const { data, error } = await supabase
    .from("couple_members")
    .select("user_id, space")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Couple membership check failed:", error.message);
    return { member: false, space: null, error: error.message };
  }

  const space =
    data && typeof (data as { space?: unknown }).space === "string"
      ? (data as { space: string }).space
      : data
        ? "couple"
        : null;

  return { member: Boolean(data), space, error: null };
}

/** Turns Supabase auth errors into warm, non-technical copy. */
export function friendlyAuthError(message: string): string {
  const normalised = message.toLowerCase();

  if (normalised.includes("invalid login credentials")) {
    return "That email and password don’t match. Check the spelling and try again.";
  }
  if (normalised.includes("email not confirmed")) {
    return "This account still needs its email confirmed. Check your inbox, or confirm it in Supabase.";
  }
  if (normalised.includes("too many") || normalised.includes("rate limit")) {
    return "Too many tries for now. Give it a minute, then try again.";
  }
  if (normalised.includes("failed to fetch") || normalised.includes("network")) {
    return "We couldn’t reach Supabase. Check your connection and try again.";
  }
  if (normalised.includes("invalid api key") || normalised.includes("jwt")) {
    return "The Supabase key in this build looks wrong. Double-check the project URL and anon key.";
  }
  return message;
}
