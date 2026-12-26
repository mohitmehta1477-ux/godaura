import { useCallback, useSyncExternalStore } from "react";

// Saved on this device only, so shoppers can keep a wishlist without signing in.
const KEY = "goddess-aura-wishlist";
const MAX = 100;
const listeners = new Set<() => void>();
let cache: string[] | null = null;

export function parseWishlist(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Adds the id if missing, removes it if present. Newest first. */
export function toggleInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((v) => v !== id) : [id, ...list].slice(0, MAX);
}

function read(): string[] {
  if (cache) return cache;
  try {
    cache = parseWishlist(localStorage.getItem(KEY));
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked — keep the in-memory list */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY: string[] = [];

export function useWishlist() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((id: string) => write(toggleInList(read(), id)), []);
  const has = useCallback((id: string) => ids.includes(id), [ids]);
  return { ids, count: ids.length, toggle, has };
}
