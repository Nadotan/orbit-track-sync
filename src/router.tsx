
import { QueryClient, focusManager } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

const STALE_TIME_MS = 5 * 60_000;
const CACHE_RETENTION_MS = 30 * 60_000;
const FOCUS_COALESCE_MS = 250;

// Only persist user-scoped Tasks and Calendar snapshots.
// Never persist the global Store, auth tokens, or notifications.
const DEVICE_CACHE_KEY = "pom-device-query-snapshots-v1";
const DEVICE_CACHE_MAX_AGE_MS = 24 * 60 * 60_000;
const DEVICE_CACHE_MAX_CHARS = 2_500_000;
const DEVICE_CACHE_MAX_ENTRIES = 16;
const DEVICE_CACHE_WRITE_DELAY_MS = 900;

interface DeviceQuerySnapshot {
  key: readonly unknown[];
  data: unknown;
  updatedAt: number;
}

function isDeviceCacheKey(key: readonly unknown[]) {
  return (
    (key[0] === "pom-simple-task-feed" &&
      key.length === 2 &&
      typeof key[1] === "string") ||
    (key[0] === "pom-calendar" &&
      key.length === 4 &&
      typeof key[1] === "string")
  );
}

function setUpDeviceCache(client: QueryClient) {
  if (typeof window === "undefined") return;

  // Restore before the app mounts. Fresh data needs no new request.
  try {
    const raw = window.localStorage.getItem(DEVICE_CACHE_KEY);
    const saved = raw
      ? JSON.parse(raw) as { entries?: DeviceQuerySnapshot[] }
      : null;

    for (const entry of saved?.entries ?? []) {
      if (
        !Array.isArray(entry.key) ||
        !isDeviceCacheKey(entry.key) ||
        !Number.isFinite(entry.updatedAt) ||
        entry.updatedAt > Date.now() ||
        Date.now() - entry.updatedAt > DEVICE_CACHE_MAX_AGE_MS
      ) {
        continue;
      }

      client.setQueryData(entry.key, entry.data, {
        updatedAt: entry.updatedAt,
      });
    }
  } catch {
    // Disabled storage or invalid data must not break POM.
  }

  const write = () => {
    try {
      const candidates = client.getQueryCache().getAll()
        .filter((query) =>
          isDeviceCacheKey(query.queryKey) &&
          query.state.status === "success" &&
          query.state.data !== undefined &&
          query.state.dataUpdatedAt > 0 &&
          Date.now() - query.state.dataUpdatedAt <=
            DEVICE_CACHE_MAX_AGE_MS
        )
        .sort(
          (a, b) =>
            b.state.dataUpdatedAt - a.state.dataUpdatedAt
        );

      const entries: DeviceQuerySnapshot[] = [];
      let total = 50;

      for (const query of candidates) {
        if (entries.length >= DEVICE_CACHE_MAX_ENTRIES) break;

        const entry: DeviceQuerySnapshot = {
          key: query.queryKey,
          data: query.state.data,
          updatedAt: query.state.dataUpdatedAt,
        };

        const encoded = JSON.stringify(entry);

        if (
          !encoded ||
          total + encoded.length > DEVICE_CACHE_MAX_CHARS
        ) {
          continue;
        }

        entries.push(entry);
        total += encoded.length;
      }

      window.localStorage.setItem(
        DEVICE_CACHE_KEY,
        JSON.stringify({ entries })
      );
    } catch {
      // Quota or private browsing restrictions are non-fatal.
    }
  };

  let pendingWrite: number | null = null;

  const scheduleWrite = () => {
    if (pendingWrite !== null) {
      window.clearTimeout(pendingWrite);
    }

    pendingWrite = window.setTimeout(() => {
      pendingWrite = null;
      write();
    }, DEVICE_CACHE_WRITE_DELAY_MS);
  };

  client.getQueryCache().subscribe((event) => {
    if (
      event.type === "updated" &&
      event.action.type === "success" &&
      !event.action.manual &&
      isDeviceCacheKey(event.query.queryKey)
    ) {
      scheduleWrite();
    }
  });

  // Task mutations update React Query optimistically.
  // Save those changes only after the server confirms success.
  window.addEventListener(
    "pom:task-cache-confirmed",
    scheduleWrite
  );
}

// TanStack Query deduplicates identical in-flight queries.
// Browser focus and visibility events are coalesced.
if (typeof window !== "undefined") {
  focusManager.setEventListener((notify) => {
    let pending: number | null = null;

    const clearPending = () => {
      if (pending !== null) {
        window.clearTimeout(pending);
        pending = null;
      }
    };

    const resume = () => {
      if (document.visibilityState !== "visible") return;

      clearPending();
      pending = window.setTimeout(() => {
        pending = null;

        if (document.visibilityState === "visible") {
          notify(true);
        }
      }, FOCUS_COALESCE_MS);
    };

    const pause = () => {
      clearPending();
      notify(false);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") pause();
      else resume();
    };

    window.addEventListener("blur", pause);
    window.addEventListener("focus", resume);
    document.addEventListener(
      "visibilitychange",
      onVisibilityChange
    );

    return () => {
      clearPending();
      window.removeEventListener("blur", pause);
      window.removeEventListener("focus", resume);
      document.removeEventListener(
        "visibilitychange",
        onVisibilityChange
      );
    };
  });
}

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        gcTime:
          typeof window === "undefined"
            ? Infinity
            : CACHE_RETENTION_MS,
        retry: 1,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
    },
  });

  setUpDeviceCache(queryClient);

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
