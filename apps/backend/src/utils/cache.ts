export interface Cached<T> {
  value: T;
  fetchedAt: string;
  cached: boolean;
}

interface Entry<T> {
  value: T;
  fetchedAt: string;
  expiresAt: number;
}

/**
 * Small in-memory TTL cache that remembers when each value was fetched.
 * Concurrent misses for the same key share one in-flight request.
 * Only use it for read data — never for signed transactions.
 */
export class TtlCache {
  private readonly entries = new Map<string, Entry<unknown>>();
  private readonly inflight = new Map<string, Promise<Entry<unknown>>>();

  constructor(private readonly maxEntries = 500) {}

  async getOrLoad<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<Cached<T>> {
    const hit = this.entries.get(key) as Entry<T> | undefined;
    if (hit && hit.expiresAt > Date.now()) {
      return { value: hit.value, fetchedAt: hit.fetchedAt, cached: true };
    }

    let pending = this.inflight.get(key) as Promise<Entry<T>> | undefined;
    if (!pending) {
      pending = load().then((value) => {
        const entry: Entry<T> = { value, fetchedAt: new Date().toISOString(), expiresAt: Date.now() + ttlMs };
        this.set(key, entry);
        return entry;
      });
      this.inflight.set(key, pending);
      pending.finally(() => this.inflight.delete(key)).catch(() => undefined);
    }
    const entry = await pending;
    return { value: entry.value, fetchedAt: entry.fetchedAt, cached: false };
  }

  clear(): void {
    this.entries.clear();
  }

  private set(key: string, entry: Entry<unknown>): void {
    if (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(key, entry);
  }
}
