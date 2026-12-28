import { getBookSpine } from "./book-spine";

export interface ShelfCourse {
  slug: string;
  name: string;
}

/** Bộ sinh số mulberry32: cùng hạt giống thì cùng dãy số trong [0, 1). */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

export const createSeed = () => Math.floor(Math.random() * 2 ** 32);

/** Rút ngẫu nhiên các môn, tránh để hai cuốn cạnh nhau trùng màu. */
export function pickCourses<T extends ShelfCourse>(
  courses: readonly T[],
  count: number,
  seed: number,
): T[] {
  const random = createRandom(seed);
  const pool = courses
    .map((course) => ({ course, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ course }) => ({
      course,
      tone: getBookSpine(course.slug, course.name).tone,
    }));
  const picked: typeof pool = [];
  while (picked.length < count && pool.length > 0) {
    const previous = picked.at(-1)?.tone;
    const index = pool.findIndex(({ tone }) => tone !== previous);
    picked.push(...pool.splice(Math.max(index, 0), 1));
  }
  return picked.map(({ course }) => course);
}
