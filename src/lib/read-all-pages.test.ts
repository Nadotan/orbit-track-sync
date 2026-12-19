import { describe, expect, test, vi } from "vitest";
import { readAllPages } from "./read-all-pages";

describe("complete meeting attendance reads", () => {
  test("includes recent responses beyond the 1,000-row cutoff", async () => {
    const responses = Array.from({ length: 1021 }, (_, id) => ({ id }));
    const read = vi.fn(async (from: number, to: number) => ({
      data: responses.slice(from, to + 1), error: null,
    }));
    expect(await readAllPages(read)).toEqual(responses);
    expect(read.mock.calls.map(([from]) => from)).toEqual([0, 1000, 1021]);
  });
  test("continues after short pages imposed by a lower service cap", async () => {
    const responses = [{ id: 1 }, { id: 2 }, { id: 3 }];
    expect(await readAllPages(async (from) => ({
      data: responses.slice(from, from + 2), error: null,
    }))).toEqual(responses);
  });
  test("rejects a failed page rather than displaying incomplete attendance", async () => {
    await expect(readAllPages(async (from) => from === 0
      ? { data: [{ id: 1 }], error: null }
      : { data: null, error: { message: "Attendance unavailable" } },
    )).rejects.toThrow("Attendance unavailable");
  });
});