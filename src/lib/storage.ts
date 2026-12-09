"use client";

/**
 * 브라우저 localStorage 저장소.
 * useSyncExternalStore로 읽어서 서버 렌더링과 어긋나지 않게 한다.
 */
import { useSyncExternalStore } from "react";
import type { ShelfItem, SkinProfile } from "./types";

const PROFILE_KEY = "chaltteok:profile";
const SHELF_KEY = "chaltteok:shelf";

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    raw = null;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 없거나 시크릿 모드 등: 이번 세션 동안은 메모리 캐시로 유지
    cache.set(key, { raw: JSON.stringify(value), value });
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PROFILE_KEY || e.key === SHELF_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY_SHELF: ShelfItem[] = [];

/** undefined = 아직 브라우저에서 읽기 전(서버 렌더링 중) */
export function useProfile(): SkinProfile | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => read<SkinProfile | null>(PROFILE_KEY, null),
    () => undefined,
  );
}

export function useShelf(): ShelfItem[] | undefined {
  return useSyncExternalStore(
    subscribe,
    () => read<ShelfItem[]>(SHELF_KEY, EMPTY_SHELF),
    () => undefined,
  );
}

export function saveProfile(profile: SkinProfile) {
  write(PROFILE_KEY, profile);
}

export function getShelf(): ShelfItem[] {
  return read<ShelfItem[]>(SHELF_KEY, EMPTY_SHELF);
}

export function addToShelf(item: ShelfItem) {
  const shelf = getShelf();
  if (shelf.some((s) => s.id === item.id)) return;
  write(SHELF_KEY, [...shelf, item]);
}

export function removeFromShelf(id: string) {
  write(
    SHELF_KEY,
    getShelf().filter((s) => s.id !== id),
  );
}
