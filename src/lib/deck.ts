/** Ít hơn chừng này thì xếp các cuốn cạnh nhau, không quay vòng. */
export const MIN_RING_BOOKS = 4;
/** Vòng cần chừng này chỗ để hai mép dãy không bị hở. */
const MIN_RING_SLOTS = 9;

const FIRST_GAP_REM = 12;
const NEXT_GAP_REM = 9.6;
const TURN_DEG = 34;

/** Ít sách thì lặp lại cả bộ cho đủ vòng, theo đúng thứ tự. */
export function fillRing<T>(books: readonly T[]): T[] {
  if (books.length < MIN_RING_BOOKS) return [...books];
  const copies = Math.ceil(MIN_RING_SLOTS / books.length);
  return Array.from({ length: copies }, () => books).flat();
}

/** Đưa khoảng cách về quãng gần nhất trên vòng, từ -count/2 tới count/2. */
export function wrapOffset(offset: number, count: number): number {
  return offset - Math.round(offset / count) * count;
}

const round = (value: number) => Number(value.toFixed(3));

export interface BookPose {
  transform: string;
  opacity: number;
  zIndex: number;
}

/**
 * Tư thế của một cuốn cách tâm `offset` cuốn. Cuốn ở giữa quay mặt ra, hai bên
 * nghiêng và lùi lại. Đúng chỗ vòng khép kín thì sách trong suốt, nên khi nhảy
 * từ mép này sang mép kia không ai thấy.
 */
export function getBookPose(offset: number, count: number): BookPose {
  const distance = Math.abs(offset);
  const side = Math.sign(offset);
  const near = Math.min(distance, 1);
  const eased = near * near * (3 - 2 * near);
  const far = Math.max(distance - 1, 0);
  const x = side * (near * FIRST_GAP_REM + far * NEXT_GAP_REM);
  const scale = 1 - 0.22 * eased - 0.02 * far;
  return {
    transform: `translateX(${round(x)}rem) perspective(60rem) rotateY(${round(-side * eased * TURN_DEG)}deg) scale(${round(scale)})`,
    opacity: round(Math.min(1, Math.max(0, (count / 2 - distance) * 2))),
    zIndex: 100 - Math.round(distance * 10),
  };
}
