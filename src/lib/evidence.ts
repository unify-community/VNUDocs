export const EVIDENCE_MAX_ITEMS = 20;
const EVIDENCE_MAX_LENGTH = 1000;
/** Giấy ủy quyền được lưu thành một ô chữ ngắn hơn. */
export const AUTHORIZATION_MAX_LENGTH = 500;

/** Mỗi dòng là một mục, bỏ dòng trống. */
export const parseEvidence = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");

/** Lỗi của ô chứng cứ. `missing` là câu báo khi để trống. */
export function getEvidenceError(
  text: string,
  missing: string,
  maxLength = Infinity,
): string | undefined {
  const items = parseEvidence(text);
  if (items.length === 0) return missing;
  if (items.length > EVIDENCE_MAX_ITEMS) {
    return `Ghi tối đa ${EVIDENCE_MAX_ITEMS} mục, đang có ${items.length}.`;
  }
  const long = items.findIndex((item) => item.length > EVIDENCE_MAX_LENGTH);
  if (long !== -1) {
    return `Mục ${long + 1} dài quá ${EVIDENCE_MAX_LENGTH} ký tự. Rút ngắn lại nhé.`;
  }
  if (items.join("\n").length > maxLength) {
    return `Viết tối đa ${maxLength} ký tự cho phần này.`;
  }
}

export interface EvidenceLink {
  href: string;
  host: string;
}
export type EvidencePart = string | EvidenceLink;

/**
 * Chỉ nhận http và https. Địa chỉ có tên đăng nhập đứng trước tên miền thường
 * dùng để giả trang khác, nên để nguyên thành chữ.
 */
function toLink(text: string): EvidenceLink | null {
  if (!/^https?:\/\//i.test(text) || !URL.canParse(text)) return null;
  const { href, host, protocol, username, password } = new URL(text);
  if (protocol !== "http:" && protocol !== "https:") return null;
  if (username !== "" || password !== "" || host === "") return null;
  return { href, host };
}

/** Tách một mục do người lạ viết thành chữ và liên kết mở được. */
export function splitEvidence(item: string): EvidencePart[] {
  const parts: EvidencePart[] = [];
  const add = (text: string) => {
    if (text === "") return;
    const last = parts.length - 1;
    const previous = parts[last];
    if (typeof previous === "string") parts[last] = previous + text;
    else parts.push(text);
  };
  for (const word of item.split(/(\s+)/)) {
    // Dấu câu ở cuối không thuộc về địa chỉ.
    const ending = /[.,;:!?)\]}"'”]*$/.exec(word)?.[0] ?? "";
    const link = toLink(word.slice(0, word.length - ending.length));
    if (link === null) add(word);
    else {
      parts.push(link);
      add(ending);
    }
  }
  return parts;
}
