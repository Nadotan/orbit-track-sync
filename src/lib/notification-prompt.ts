import type { Role } from "./types";

export function shouldPromptForNotifications(roles: readonly Role[], enabled: boolean) {
  return !roles.includes("Mentor") && !enabled;
}