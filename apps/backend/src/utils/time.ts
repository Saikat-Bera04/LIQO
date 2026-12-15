export function nowIso(): string {
  return new Date().toISOString();
}

export function ageMs(isoTimestamp: string, now: number = Date.now()): number {
  return Math.max(0, now - Date.parse(isoTimestamp));
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
