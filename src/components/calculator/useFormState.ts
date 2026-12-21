"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { restoreFormState, STORAGE_KEY, type FormState } from "@/lib/form";

/**
 * The form state lives in localStorage, so it survives reloads, and React reads
 * it through useSyncExternalStore: the server renders a blank form, the client
 * swaps in the saved one right after hydration, and other tabs stay in sync.
 * If storage is blocked (some private modes), state is kept in memory instead.
 */

const listeners = new Set<() => void>();
let memory: string | null = null;
let storageWorks = true;

function read(): string | null {
  if (!storageWorks) return memory;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    storageWorks = false;
    return memory;
  }
}

function write(raw: string): void {
  memory = raw;
  if (storageWorks) {
    try {
      window.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      storageWorks = false;
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFormState(): [FormState, (update: (current: FormState) => FormState) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const state = useMemo(() => restoreFormState(raw), [raw]);
  const update = useCallback((fn: (current: FormState) => FormState) => {
    write(JSON.stringify(fn(restoreFormState(read()))));
  }, []);
  return [state, update];
}
