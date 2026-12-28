import type { DocumentFormat } from "./types";

const MEGABYTE = 1024 ** 2;

/** Cùng giới hạn với máy chủ, tính cả PDF ghép từ ảnh. */
export const MAX_FILE_BYTES = 25 * MEGABYTE;
export const MAX_FILE_LABEL = `${MAX_FILE_BYTES / MEGABYTE} MB`;
export const MAX_IMAGES = 40;
/** Số byte đầu cần đọc để nhận ra loại tệp. */
export const HEAD_BYTES = 1024;

const imageExtensions = ["jpg", "jpeg", "png"] as const;
const markdownExtensions = ["md", "markdown"] as const;
const codeExtensions = [
  "asm",
  "c",
  "cc",
  "cpp",
  "cs",
  "css",
  "go",
  "h",
  "hpp",
  "html",
  "ino",
  "ipynb",
  "java",
  "js",
  "json",
  "jsx",
  "kt",
  "m",
  "php",
  "py",
  "r",
  "rb",
  "rs",
  "s",
  "sh",
  "sql",
  "swift",
  "ts",
  "tsx",
  "v",
  "vhd",
] as const;

const toAccept = (extensions: readonly string[]) =>
  extensions.map((extension) => `.${extension}`).join(",");

/** Thuộc tính accept của ô chọn tệp. Kéo thả bỏ qua nó nên vẫn phải kiểm tra. */
export const imageAccept = toAccept(imageExtensions);
export const documentAccept = toAccept([
  "pdf",
  ...imageExtensions,
  ...markdownExtensions,
  ...codeExtensions,
]);
export const evidenceAccept = toAccept(["pdf", ...imageExtensions]);

export interface FileFacts {
  name: string;
  size: number;
  /** HEAD_BYTES byte đầu tiên. */
  head: Uint8Array;
}

export type FileKind = DocumentFormat | "image";

const startsWith = (head: Uint8Array, signature: readonly number[]) =>
  signature.every((byte, index) => head[index] === byte);

const signatures = {
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  pdf: [0x25, 0x50, 0x44, 0x46, 0x2d],
} as const;

/** "RIFF", 4 byte dung lượng, rồi "WEBP". */
const isWebp = (head: Uint8Array) =>
  startsWith(head, [0x52, 0x49, 0x46, 0x46]) &&
  startsWith(head.subarray(8), [0x57, 0x45, 0x42, 0x50]);

export const hasImageSignature = (
  head: Uint8Array,
  format: "jpg" | "png" | "webp",
) => (format === "webp" ? isWebp(head) : startsWith(head, signatures[format]));

/** Chuẩn PDF cho phép vài byte thừa trước "%PDF-". */
function isPdf(head: Uint8Array): boolean {
  const last = head.length - signatures.pdf.length;
  for (let start = 0; start <= last; start += 1) {
    if (startsWith(head.subarray(start), signatures.pdf)) return true;
  }
  return false;
}

/** Tệp nhị phân gần như luôn có byte 0 ngay ở đầu, tệp chữ thì không. */
const isText = (head: Uint8Array) =>
  !head.includes(0) &&
  !startsWith(head, signatures.jpg) &&
  !startsWith(head, signatures.pdf);

const getExtension = (name: string) =>
  /\.([^.]+)$/.exec(name)?.[1]?.toLowerCase() ?? "";

const has = (extensions: readonly string[], extension: string) =>
  extensions.includes(extension);

/** Định dạng lưu ở máy chủ, chỉ xét đuôi tệp. Ảnh đã được ghép thành PDF. */
export function getStoredFormat(name: string): DocumentFormat | null {
  const extension = getExtension(name);
  if (extension === "pdf") return "pdf";
  if (has(markdownExtensions, extension)) return "markdown";
  return has(codeExtensions, extension) ? "code" : null;
}

/** Tệp máy chủ nhận: đuôi được hỗ trợ và có tên đứng trước đuôi. */
export const isUploadName = (name: string) =>
  !name.startsWith(".") && getStoredFormat(name) !== null;

/** null khi đuôi tệp lạ, hoặc nội dung không khớp với đuôi. */
export function getFileKind({ name, head }: FileFacts): FileKind | null {
  const extension = getExtension(name);
  if (extension === "pdf") return isPdf(head) ? "pdf" : null;
  if (extension === "png") {
    return startsWith(head, signatures.png) ? "image" : null;
  }
  if (has(imageExtensions, extension)) {
    return startsWith(head, signatures.jpg) ? "image" : null;
  }
  if (!isText(head)) return null;
  if (has(markdownExtensions, extension)) return "markdown";
  return has(codeExtensions, extension) ? "code" : null;
}

export type FileCheck =
  { kind: FileKind; error?: undefined } | { kind?: undefined; error: string };

const isKnownExtension = (name: string) =>
  documentAccept.split(",").includes(`.${getExtension(name)}`);

function getSizeError({ name, size }: FileFacts): string | undefined {
  if (size === 0) return `“${name}” không có nội dung. Chọn tệp khác.`;
  if (size > MAX_FILE_BYTES) {
    return `“${name}” nặng hơn ${MAX_FILE_LABEL}. Giảm dung lượng rồi chọn lại.`;
  }
}

/** Kiểm tra một lượt chọn hoặc kéo thả, cộng với phần đã chọn từ trước. */
export function checkFiles(
  files: readonly FileFacts[],
  current: { kind: FileKind; count: number } | null,
): FileCheck {
  const kinds: FileKind[] = [];
  for (const file of files) {
    const sizeError = getSizeError(file);
    if (sizeError !== undefined) return { error: sizeError };
    const kind = getFileKind(file);
    if (kind === null) {
      return {
        error: isKnownExtension(file.name)
          ? `Nội dung của “${file.name}” không khớp với đuôi tệp. Mở thử trên máy rồi chọn lại.`
          : `Không nhận “${file.name}”. Chọn PDF, Markdown, code, hoặc ảnh JPG, PNG.`,
      };
    }
    kinds.push(kind);
  }

  const [kind] = kinds;
  if (kind === undefined) return { error: "Chọn ít nhất một tệp." };
  const all = current === null ? kinds : [current.kind, ...kinds];
  const imageCount = all.filter((item) => item === "image").length;
  if (imageCount > 0 && imageCount < all.length) {
    return {
      error:
        "Không gộp ảnh với tệp khác được. Gửi thành hai tài liệu, hoặc bỏ tệp đang chọn trước.",
    };
  }
  if (imageCount === 0 && kinds.length > 1) {
    return { error: "Mỗi lần chỉ gửi được một tệp. Chọn lại một tệp." };
  }
  if (kind === "image" && (current?.count ?? 0) + kinds.length > MAX_IMAGES) {
    return {
      error: `Mỗi tài liệu nhận tối đa ${MAX_IMAGES} ảnh. Bớt ảnh rồi chọn lại.`,
    };
  }
  return { kind };
}

/** Chứng cứ của hồ sơ gỡ bỏ: đúng một ảnh hoặc một tệp PDF. */
export const wrongEvidenceType = "Chứng cứ phải là ảnh JPG, PNG hoặc tệp PDF.";

export function getEvidenceError(file: FileFacts): string | undefined {
  const sizeError = getSizeError(file);
  if (sizeError !== undefined) return sizeError;
  const kind = getFileKind(file);
  if (kind !== "image" && kind !== "pdf") {
    return wrongEvidenceType;
  }
}

/** Đổi chỗ một mục, trả về mảng cũ khi vị trí mới nằm ngoài mảng. */
export function moveItem<T>(
  items: readonly T[],
  from: number,
  to: number,
): readonly T[] {
  const item = items[from];
  if (item === undefined || to < 0 || to >= items.length || from === to) {
    return items;
  }
  return items.toSpliced(from, 1).toSpliced(to, 0, item);
}
