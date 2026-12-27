import { stripSamplePrefix } from "./format";

/** Hệ điều hành giới hạn 255 byte, chữ có dấu tốn tới 3 byte. Chừa chỗ cho đuôi. */
const MAX_NAME_BYTES = 200;
const FALLBACK_NAME = "Tài liệu";

/** Windows không cho đặt tên tệp trùng tên thiết bị. */
const reservedName = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

/** Đuôi tệp gồm cả dấu chấm, rỗng khi tên không có đuôi. */
export const getExtension = (fileName: string) =>
  /\.[a-z0-9]+$/i.exec(fileName)?.[0].toLowerCase() ?? "";

function cutToBytes(text: string, limit: number): string {
  const encoder = new TextEncoder();
  let size = 0;
  let result = "";
  for (const character of text) {
    size += encoder.encode(character).length;
    if (size > limit) break;
    result += character;
  }
  return result;
}

/** Tên tệp tải xuống: tên tài liệu bỏ ký tự hệ điều hành cấm, kèm đuôi của tệp. */
export function getDownloadName(title: string, fileName: string): string {
  const cleaned = stripSamplePrefix(title)
    .normalize("NFC")
    // Ký tự điều khiển và ký tự đảo chiều chữ có thể giấu đuôi tệp thật.
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ")
    .replace(/[<>:"/\\|?*]/g, " ")
    .replace(/\s+/g, " ");
  const name = cutToBytes(cleaned.trim(), MAX_NAME_BYTES).replace(
    /^[.\s]+|[.\s]+$/g,
    "",
  );
  if (name === "") return `${FALLBACK_NAME}${getExtension(fileName)}`;
  const safeName = reservedName.test(name) ? `${name} tài liệu` : name;
  return `${safeName}${getExtension(fileName)}`;
}
