export const spineTones = [
  "sky",
  "butter",
  "plum",
  "lilac",
  "mulberry",
  "white",
  "violet",
  "coral",
] as const;
export type SpineTone = (typeof spineTones)[number];

const HEIGHT_STEPS = 10;
/** Tên dài hơn mức này phải xuống dòng thứ hai, nên cần gáy rộng. */
const NARROW_SPINE_LENGTH = 26;
// Hạt giống chọn sao cho hai cuốn cạnh nhau trên kệ hiện tại không trùng màu.
const SEED = 47902;

export interface BookSpine {
  tone: SpineTone;
  /** Từ 0 đến 9, càng lớn gáy càng cao. */
  height: number;
  width: "narrow" | "wide";
}

function hash(text: string): number {
  let value = SEED;
  for (const character of text) {
    value = Math.imul(value ^ (character.codePointAt(0) ?? 0), 16777619) >>> 0;
  }
  return (value ^ (value >>> 15)) >>> 0;
}

/** Hình dáng gáy sách cố định theo môn, không đổi giữa các lần tải trang. */
export function getBookSpine(slug: string, name: string): BookSpine {
  const value = hash(slug);
  return {
    tone: spineTones[value % spineTones.length] ?? "sky",
    height: Math.floor(value / spineTones.length) % HEIGHT_STEPS,
    width: name.length > NARROW_SPINE_LENGTH ? "wide" : "narrow",
  };
}
