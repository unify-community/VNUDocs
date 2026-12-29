import type { Course } from "../types";
// Reuse only the public catalog within one warm server. Never retain request
// objects, document metadata or user identity. Bound both time and key count.
export function catalogWindow<T>(limit: number, ttl: number) {
  const entries = new Map<string, { until: number; value: Promise<T> }>();
  function get(key: string, load: () => Promise<T>) {
    const now = Date.now();
    const entry = entries.get(key);
    if (entry && entry.until > now) return entry.value;
    entries.delete(key);
    if (entries.size >= limit) entries.delete(entries.keys().next().value!);
    const value = load();
    entries.set(key, { until: now + ttl, value });
    void value.catch(() => {
      if (entries.get(key)?.value === value) entries.delete(key);
    });
    return value;
  }
  return { get, clear: () => entries.clear() };
}

export const snapshots = catalogWindow<{
  courses: Course[];
  bySlug: Map<string, Course>;
  matches: ReturnType<typeof catalogWindow<Course[]>>;
}>(1, 10000);
export const resetCourseSnapshot = snapshots.clear;
