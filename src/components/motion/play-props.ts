/*
 * Các hiệu ứng ở page-play.tsx ghi `style` và thuộc tính thẳng lên phần tử. Người
 * dùng có thể đưa chuột vào trước khi React nhận xong phần HTML đó, lúc ấy HTML
 * khác với bản React dựng ra và Next báo lỗi hydration. `suppressHydrationWarning`
 * chỉ bỏ qua khác biệt thuộc tính của đúng phần tử này, không bỏ qua phần bên
 * trong. Vì vậy luôn gắn hiệu ứng qua các hàm dưới đây.
 */

/** Thẻ nghiêng theo chuột (attach-tilt.ts). */
export const tiltCard = {
  "data-tilt-card": "",
  suppressHydrationWarning: true,
} as const;

/** Hình trang trí bấm được (attach-play.ts). */
export const poke = {
  "data-poke": "",
  suppressHydrationWarning: true,
} as const;

/** Bấm vào thì tung thêm giấy vụn. */
export const pokeConfetti = { ...poke, "data-poke": "confetti" } as const;

/** Con ngươi nhìn theo chuột. */
export const gaze = {
  "data-gaze": "",
  suppressHydrationWarning: true,
} as const;
