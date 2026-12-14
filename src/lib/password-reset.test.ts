import { describe, expect, test, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isRecoveryLink, requestPasswordReset, saveRecoveredPassword } from "./password-reset";

function mockClient() {
  const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
  const updateUser = vi.fn().mockResolvedValue({ error: null });
  const client = { auth: { resetPasswordForEmail, updateUser } } as unknown as SupabaseClient;
  return { client, resetPasswordForEmail, updateUser };
}

describe("password recovery", () => {
  test("requests an email with a same-origin public reset destination", async () => {
    const { client, resetPasswordForEmail } = mockClient();
    await requestPasswordReset(client, " member@example.com ", "https://pom8175.lovable.app");
    expect(resetPasswordForEmail).toHaveBeenCalledWith("member@example.com", {
      redirectTo: "https://pom8175.lovable.app/reset-password",
    });
  });

  test("does not claim success when sending fails", async () => {
    const { client, resetPasswordForEmail } = mockClient();
    resetPasswordForEmail.mockResolvedValue({ error: new Error("send failed") });
    await expect(requestPasswordReset(client, "member@example.com", "https://pom8175.lovable.app")).rejects.toThrow("send failed");
  });

  test("requires a recovery link, rejecting normal sign-in and expired links", () => {
    expect(isRecoveryLink("#type=recovery&access_token=test&refresh_token=test")).toBe(true);
    expect(isRecoveryLink("")).toBe(false);
    expect(isRecoveryLink("#type=signup")).toBe(false);
    expect(isRecoveryLink("#type=recovery&error=access_denied&error_description=expired")).toBe(false);
  });

  test("rejects mismatched passwords before updating the account", async () => {
    const { client, updateUser } = mockClient();
    await expect(saveRecoveredPassword(client, "new-password", "different-password")).rejects.toThrow("Passwords do not match");
    expect(updateUser).not.toHaveBeenCalled();
  });

  test("keeps the existing six-character minimum", async () => {
    const { client, updateUser } = mockClient();
    await expect(saveRecoveredPassword(client, "short", "short")).rejects.toThrow("at least 6 characters");
    expect(updateUser).not.toHaveBeenCalled();
  });

  test("updates a recovery password without requiring the old password", async () => {
    const { client, updateUser } = mockClient();
    await saveRecoveredPassword(client, "new-password", "new-password");
    expect(updateUser).toHaveBeenCalledWith({ password: "new-password" });
  });

  test("propagates rejected password updates", async () => {
    const { client, updateUser } = mockClient();
    updateUser.mockResolvedValue({ error: new Error("Link expired") });
    await expect(saveRecoveredPassword(client, "new-password", "new-password")).rejects.toThrow("Link expired");
  });
});