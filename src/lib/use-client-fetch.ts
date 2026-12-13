"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/client";
import { useDataVersion } from "@/lib/data-version";

type FetchArgs = { [k: string]: string | number };

/**
 * Shared fetch-state pattern for client-side list filtering (same strategy
 * as the dashboard): aborts in-flight requests, discards superseded
 * responses, keeps previous data visible during updates, and refetches the
 * current query when a CRUD mutation bumps the data version (freshness
 * without any caching).
 */
export function useClientFetch<T>(buildUrl: (args: FetchArgs) => string) {
  const [data, setData] = useState<T | null>(null);
  const [updating, setUpdating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const lastArgsRef = useRef<FetchArgs | null>(null);
  const buildUrlRef = useRef(buildUrl);
  buildUrlRef.current = buildUrl;

  const run = useCallback((args: FetchArgs) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;
    lastArgsRef.current = args;
    setUpdating(true);
    apiFetch<T>(buildUrlRef.current(args), { signal: controller.signal })
      .then((fresh) => {
        if (seq === seqRef.current) setData(fresh);
      })
      .catch((err) => {
        if ((err instanceof DOMException && err.name === "AbortError") || seq !== seqRef.current) return;
        console.error(err);
      })
      .finally(() => {
        if (seq === seqRef.current) setUpdating(false);
      });
  }, []);

  const dataVersion = useDataVersion();
  useEffect(() => {
    if (dataVersion > 0 && lastArgsRef.current) run(lastArgsRef.current);
  }, [dataVersion, run]);

  return { data, updating, run };
}
