/**
 * Nhịp 30 khung hình mỗi giây dùng chung cho mọi chuyển động lặp mãi (nền lụa,
 * khối 3D bồng bềnh). Nếu mỗi thứ tự chạy theo tần số màn hình thì máy có màn
 * 144Hz hay 165Hz phải vẽ lại cả trang gấp năm lần, nóng máy và giật.
 */
type Tick = (seconds: number, step: number) => void;

const FRAME_MS = 1000 / 30;
/** Tab bị ẩn hay máy khựng thì chỉ tính tối đa chừng này, để hình không nhảy. */
const MAX_STEP_S = 0.1;
const ticks = new Set<Tick>();
let frame = 0;
let last = 0;
let seconds = 0;

function run(now: number) {
  frame = requestAnimationFrame(run);
  // Trừ 2ms để màn hình 60Hz không lỡ nhịp vì sai số của đồng hồ.
  if (now - last < FRAME_MS - 2) return;
  const step = Math.min((now - last) / 1000, MAX_STEP_S);
  last = now;
  seconds += step;
  ticks.forEach((tick) => tick(seconds, step));
}

/** Trả về hàm dừng. */
export function addTick(tick: Tick) {
  ticks.add(tick);
  frame ||= requestAnimationFrame(run);
  return () => {
    ticks.delete(tick);
    if (ticks.size > 0) return;
    cancelAnimationFrame(frame);
    frame = 0;
  };
}
