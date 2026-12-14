"use client";

import { useSyncExternalStore } from "react";

/**
 * Lightweight freshness signal for client-side list views.
 *
 * Mutating components (forms, modals, row actions) call bumpDataVersion()
 * after a successful create/update/delete; client views that own their own
 * data fetches re-run their current query when the version changes. This
 * keeps list data fresh after mutations without any caching layer and
 * without full server re-renders.
 */

let version = 0;
const listeners = new Set<() => void>();

export function bumpDataVersion(): void {
  version += 1;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Current data version. Starts at 0; increments on every business mutation. */
export function useDataVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}
