import type { SupabaseClient } from "@supabase/supabase-js";

export async function requestPasswordReset(client: SupabaseClient, email: string, origin: string) {
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${origin}/reset-password`,
  });
  if (error) throw error;
}

export function isRecoveryLink(hash: string) {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return params.get("type") === "recovery" && !params.has("error") && !params.has("error_description");
}

export async function saveRecoveredPassword(client: SupabaseClient, password: string, confirmation: string) {
  if (password.length < 6) throw new Error("Use at least 6 characters for your password.");
  if (password !== confirmation) throw new Error("Passwords do not match.");
  const { error } = await client.auth.updateUser({ password });
  if (error) throw error;
}