/** Gấp đôi cỡ hiện trên trang để nét ở màn hình mật độ cao. */
const WIDTH = 208;
const HEIGHT = 264;

/** Mở từng ảnh một, vì 40 ảnh chụp mở cùng lúc thì điện thoại hết bộ nhớ. */
let queue = Promise.resolve();

async function draw(canvas: HTMLCanvasElement, file: File) {
  if (!canvas.isConnected) return;
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.max(WIDTH / bitmap.width, HEIGHT / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas
    .getContext("2d")
    ?.drawImage(
      bitmap,
      (WIDTH - width) / 2,
      (HEIGHT - height) / 2,
      width,
      height,
    );
  bitmap.close();
}

/** Ref của ô xem trước một ảnh, cắt cho vừa ô. */
export const createThumbnailRef =
  (file: File) => (canvas: HTMLCanvasElement | null) => {
    if (canvas === null) return;
    // Ảnh hỏng thì ô để trống, lỗi được báo rõ lúc ghép.
    queue = queue.then(() => draw(canvas, file)).catch(() => undefined);
  };
