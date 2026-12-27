import { HEAD_BYTES, type FileFacts } from "@/lib/upload-files";

/** Đọc phần đầu tệp để nhận ra loại, không đọc cả tệp. */
async function readFacts(file: File): Promise<FileFacts> {
  const head = await file.slice(0, HEAD_BYTES).arrayBuffer();
  return { name: file.name, size: file.size, head: new Uint8Array(head) };
}

/** null khi máy không cho đọc, ví dụ thư mục được kéo vào hay tệp vừa bị xóa. */
export async function readAllFacts(
  files: readonly File[],
): Promise<FileFacts[] | null> {
  try {
    return await Promise.all(files.map(readFacts));
  } catch {
    return null;
  }
}

export const unreadableFile =
  "Không đọc được tệp vừa chọn. Kiểm tra tệp còn trên máy rồi chọn lại.";
