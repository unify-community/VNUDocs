const MAX_WIDTH = 1600;

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));

/**
 * Vẽ lại ảnh rộng tối đa 1600 điểm ảnh để trang mở nhanh. Ảnh xuất ra không còn
 * metadata, gồm cả vị trí chụp. Lỗi khi trình duyệt không mở được ảnh.
 */
export async function shrinkImage(
  file: Blob,
  maxWidth = MAX_WIDTH,
): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("Trình duyệt không vẽ được ảnh");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const webp = await toBlob(canvas, "image/webp");
  // Safari chưa xuất được WebP thì trả về PNG, ảnh chụp sẽ rất nặng.
  const result =
    webp?.type === "image/webp" ? webp : await toBlob(canvas, "image/jpeg");
  if (result === null) throw new Error("Trình duyệt không xuất được ảnh");
  return result;
}

export const toDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
