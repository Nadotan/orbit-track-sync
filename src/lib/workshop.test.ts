import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), send: vi.fn(), open: false }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      validator: () => builder,
      handler: (handler: unknown) => handler,
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
vi.mock("./push.server", () => ({ sendPushToUsers: mocks.send }));

import { setWorkshopStatus } from "./workshop.functions";
import { isUserPreferenceKey } from "./preferences";
import { getPreferencesForUser } from "./preferences.server";

const update = setWorkshopStatus as unknown as (input: {
  data: { isOpen: boolean };
  context: { userId: string };
}) => Promise<{ changed: boolean; pushesSent: number }>;

beforeEach(() => {
  mocks.open = false;
  mocks.send.mockReset().mockResolvedValue(5);
  mocks.from.mockReset().mockImplementation((table: string) => {
    const result = {
      error: null,
      data: table === "workshop_status"
        ? { is_open: mocks.open }
        : table === "user_preferences"
          ? [{ preference_key: "workshop_clock_start_reminder", enabled: false }]
          : [{ id: "opener" }, { id: "student" }, { id: "mentor" }, { id: "running-clock" }, { id: "opted-out" }],
    };
    const query = {
      select: () => query,
      eq: () => query,
      order: () => query,
      range: () => Promise.resolve(result),
      maybeSingle: () => Promise.resolve(table === "profiles" ? { data: { name: "Neta" }, error: null } : result),
      upsert: () => Promise.resolve({ error: null }),
      then: Promise.resolve(result).then.bind(Promise.resolve(result)),
    };
    return query;
  });
});

describe("workshop opening alerts", () => {
  test("opening includes everyone, even the opener, mentors, running clocks and old opt-outs", async () => {
    const result = await update({ data: { isOpen: true }, context: { userId: "opener" } });
    expect(result.pushesSent).toBe(5);
    expect(mocks.send.mock.calls[0]?.[0]).toEqual(["opener", "student", "mentor", "running-clock", "opted-out"]);
    expect(mocks.from.mock.calls.map(([table]) => table)).toEqual(["workshop_status", "profiles", "workshop_status", "profiles"]);
  });

  test("closing the workshop sends no opening alert", async () => {
    mocks.open = true;
    await update({ data: { isOpen: false }, context: { userId: "opener" } });
    expect(mocks.send).not.toHaveBeenCalled();
  });

  test("an already-open workshop sends no duplicate opening alert", async () => {
    mocks.open = true;
    const result = await update({ data: { isOpen: true }, context: { userId: "opener" } });
    expect(result.changed).toBe(false);
    expect(mocks.send).not.toHaveBeenCalled();
  });

  test("the retired workshop opt-out is no longer an accepted preference", async () => {
    expect(isUserPreferenceKey("workshop_clock_start_reminder")).toBe(false);
    expect(await getPreferencesForUser("opted-out")).toEqual({ clock_reminders: true, new_meeting_notifications: false });
  });
});