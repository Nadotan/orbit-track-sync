import { describe, expect, test } from "vitest";
import { shouldPromptForNotifications } from "./notification-prompt";

describe("notification enable prompt", () => {
  test("members without notifications are prompted, including admins", () => {
    expect(shouldPromptForNotifications(["User"], false)).toBe(true);
    expect(shouldPromptForNotifications(["Admin"], false)).toBe(true);
  });
  test("mentors are excluded even when they are also admins", () => {
    expect(shouldPromptForNotifications(["Mentor"], false)).toBe(false);
    expect(shouldPromptForNotifications(["Admin", "Mentor"], false)).toBe(false);
  });
  test("members with notifications enabled are not prompted", () => {
    expect(shouldPromptForNotifications(["User"], true)).toBe(false);
  });
});