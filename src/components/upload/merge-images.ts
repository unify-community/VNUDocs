/** Đủ nét để đọc chữ viết tay khi phóng to, mà 40 ảnh vẫn gọn. */
const MAX_EDGE = 2200;
const JPEG_QUALITY = 0.82;
/** Cạnh dài của giấy A4, tính bằng point. */
const PAGE_EDGE = 842;

/** Lỗi đã có sẵn câu để hiện cho người dùng. */
export class ImageError extends Error {}

/**
 * Vẽ lại ảnh theo đúng chiều chụp. Ảnh mới chỉ còn điểm ảnh, không mang theo
 * metadata hay vị trí GPS của ảnh gốc.
 */
async function redraw(file: File): Promise<{ bytes: ArrayBuffer; ratio: number }> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageError(
      `Không mở được “${file.name}”. Xóa ảnh này hoặc chọn ảnh khác rồi gửi lại.`,
    );
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("Trình duyệt không cấp canvas 2D");
  // JPEG không có phần trong suốt, để trống thì thành màu đen.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
  if (blob === null) throw new Error("Trình duyệt không xuất được ảnh");
  return {
    bytes: await blob.arrayBuffer(),
    ratio: canvas.width / canvas.height,
  };
}

/** Ghép ảnh thành một PDF ngay trong trình duyệt, mỗi ảnh một trang. */
export async function mergeImages(
  files: readonly File[],
  /** Gọi trước mỗi ảnh với số ảnh đã xong. */
  onProgress: (doneCount: number) => void,
  signal: AbortSignal,
): Promise<Blob> {
  // Thư viện nặng, chỉ người gửi ảnh mới phải tải.
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  // Lần lượt từng ảnh để không giữ nhiều ảnh lớn trong bộ nhớ.
  for (const [index, file] of files.entries()) {
    signal.throwIfAborted();
    onProgress(index);
    const { bytes, ratio } = await redraw(file);
    const size: [number, number] =
      ratio > 1
        ? [PAGE_EDGE, PAGE_EDGE / ratio]
        : [PAGE_EDGE * ratio, PAGE_EDGE];
    const image = await pdf.embedJpg(bytes);
    pdf
      .addPage(size)
      .drawImage(image, { x: 0, y: 0, width: size[0], height: size[1] });
  }
  onProgress(files.length);
  const merged = await pdf.save();
  signal.throwIfAborted();
  return new Blob([new Uint8Array(merged)], { type: "application/pdf" });
}
