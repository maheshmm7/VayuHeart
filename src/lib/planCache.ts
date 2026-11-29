import type { ActionPlan } from "./schemas";

interface CacheEntry {
  plan: ActionPlan;
  source: "gemini" | "simulation";
  model: string;
  fallbackReason?: string;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 60;

/**
 * Simple bounded TTL cache to avoid redundant GenAI calls for identical contexts.
 */
class PlanResponseCache {
  private readonly store = new Map<string, CacheEntry>();

  get(key: string): CacheEntry | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh recency
    this.store.delete(key);
    this.store.set(key, entry);
    return entry;
  }

  set(key: string, value: Omit<CacheEntry, "expiresAt">, ttlMs = DEFAULT_TTL_MS): void {
    if (this.store.size >= MAX_ENTRIES) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      ...value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  clear(): void {
    this.store.clear();
  }
}

export const planCache = new PlanResponseCache();
