import { AUTHORIZATION_MAX_LENGTH, getEvidenceError } from "./evidence";
import type { TakedownRequesterType, TakedownTrack } from "./types";

/** Người gửi tự chọn. Người được ủy quyền vẫn là phía chủ thể quyền. */
export type RequesterRole = "owner" | "representative" | "authority";

export const requesterRoleLabels: Record<RequesterRole, string> = {
  owner: "Chủ sở hữu nội dung",
  representative: "Người được ủy quyền",
  authority: "Cơ quan nhà nước",
};

export const toRequesterType = (
  role: RequesterRole | null,
): TakedownRequesterType => {
  if (role === null) return "other";
  return role === "authority" ? "authority" : "rights_holder";
};

/** Thông tin định danh theo mục 3 và 4.2 của docs/legal/takedown.md. */
export interface Identity {
  name: string;
  email: string;
  phone: string;
  idNumber: string;
  address: string;
}

export const emptyIdentity: Identity = {
  name: "",
  email: "",
  phone: "",
  idNumber: "",
  address: "",
};

export const DESCRIPTION_MAX = 2000;
/** Khớp với giới hạn của máy chủ. */
const NAME_MAX = 200;
const ADDRESS_MAX = 500;
const EMAIL_MAX = 255;

/** Phần định danh để gửi, bỏ khoảng trắng thừa. */
export const toParty = (identity: Identity): Identity => ({
  name: identity.name.trim(),
  email: identity.email.trim(),
  phone: identity.phone.trim(),
  idNumber: identity.idNumber.replace(/\s/g, ""),
  address: identity.address.trim(),
});

const trimmedLength = (text: string) => [...text.trim()].length;

/** `missing` là câu báo khi để trống. */
function getTextError(text: string, missing: string): string | undefined {
  const length = trimmedLength(text);
  if (length === 0) return missing;
  if (length > DESCRIPTION_MAX) {
    return `Viết tối đa ${DESCRIPTION_MAX} ký tự, đang có ${length}.`;
  }
}

export function getIdentityErrors({
  name,
  email,
  phone,
  idNumber,
  address,
}: Identity): Partial<Record<keyof Identity, string>> {
  const errors: Partial<Record<keyof Identity, string>> = {};
  if (name.trim() === "") errors.name = "Ghi họ tên hoặc tên tổ chức.";
  else if (name.trim().length > NAME_MAX) {
    errors.name = `Viết tối đa ${NAME_MAX} ký tự.`;
  }
  if (
    !/^[\w.+'-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(email.trim()) ||
    email.trim().length > EMAIL_MAX
  ) {
    errors.email = "Ghi email đúng dạng, ví dụ ten@example.com.";
  }
  if (!/^\+?\d{9,15}$/.test(phone.replace(/[\s.()-]/g, ""))) {
    errors.phone = "Ghi số điện thoại từ 9 đến 15 chữ số.";
  }
  if (!/^[a-z0-9]{8,12}$/i.test(idNumber.replace(/\s/g, ""))) {
    errors.idNumber = "Ghi số CCCD, CMND hoặc hộ chiếu, từ 8 đến 12 ký tự.";
  }
  if (address.trim() === "") errors.address = "Ghi địa chỉ liên hệ.";
  else if (address.trim().length > ADDRESS_MAX) {
    errors.address = `Viết tối đa ${ADDRESS_MAX} ký tự.`;
  }
  return errors;
}

/**
 * Id tài liệu trong một đường dẫn của VNUDocs, null khi không phải. Nhận cả
 * phần sau tên miền, và địa chỉ thiếu "https://".
 */
export function parseDocumentLink(link: string, host: string): string | null {
  const text = link.trim();
  if (text === "" || /\s/.test(text)) return null;
  let href = text;
  if (text.startsWith("/")) href = `https://${host}${text}`;
  else if (!/^https?:\/\//i.test(text)) href = `https://${text}`;
  if (!URL.canParse(href)) return null;
  const url = new URL(href);
  if (url.host.toLowerCase() !== host.toLowerCase()) return null;
  const id = /^\/documents\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (id === undefined) return null;
  try {
    return decodeURIComponent(id);
  } catch {
    return null;
  }
}

export const isUuid = (text: string) =>
  /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(text);

export interface TakedownDraft extends Identity {
  track: TakedownTrack | null;
  link: string;
  description: string;
  role: RequesterRole | null;
  /** Mỗi dòng một liên kết hoặc một mô tả. */
  evidence: string;
  authorization: string;
  isCommitted: boolean;
}

/** Đúng thứ tự trên trang, để đưa focus tới ô lỗi đầu tiên. */
export const takedownFields = [
  "track",
  "link",
  "description",
  "role",
  "name",
  "email",
  "phone",
  "idNumber",
  "address",
  "evidence",
  "authorization",
  "isCommitted",
] as const;
export type TakedownField = (typeof takedownFields)[number];

/** Khẩn cấp chỉ cần đường dẫn và mô tả. Bản quyền cần đủ hồ sơ theo mục 3. */
export function getTakedownErrors(
  draft: TakedownDraft,
  context: {
    host: string;
    documentExists: (id: string) => boolean;
  },
): Partial<Record<TakedownField, string>> {
  const { track, link, description, role, isCommitted } = draft;
  const errors: Partial<Record<TakedownField, string>> = {};
  if (track === null) errors.track = "Chọn một trong hai loại yêu cầu.";

  const documentId = parseDocumentLink(link, context.host);
  if (link.trim() === "") errors.link = "Dán đường dẫn của tài liệu.";
  else if (documentId === null) {
    errors.link = `Đường dẫn phải là trang tài liệu của VNUDocs, dạng ${context.host}/documents/...`;
  } else if (!context.documentExists(documentId)) {
    errors.link =
      "Không có tài liệu nào ở đường dẫn này. Mở lại trang tài liệu rồi chép địa chỉ.";
  }
  const descriptionError = getTextError(
    description,
    "Mô tả phần vi phạm và vì sao.",
  );
  if (descriptionError !== undefined) errors.description = descriptionError;
  if (track !== "B") return errors;

  if (role === null) errors.role = "Chọn bạn gửi với tư cách nào.";
  Object.assign(errors, getIdentityErrors(draft));
  const evidenceError = getEvidenceError(
    draft.evidence,
    "Thêm chứng cứ của bạn.",
  );
  if (evidenceError !== undefined) errors.evidence = evidenceError;
  const authorizationError =
    role === "representative"
      ? getEvidenceError(
          draft.authorization,
          "Gửi thay người khác thì phải kèm giấy ủy quyền.",
          AUTHORIZATION_MAX_LENGTH,
        )
      : undefined;
  if (authorizationError !== undefined) {
    errors.authorization = authorizationError;
  }
  if (!isCommitted) {
    errors.isCommitted = "Cần xác nhận bạn chịu trách nhiệm về hồ sơ này.";
  }
  return errors;
}

export interface CounterDraft extends Identity {
  statement: string;
  evidence: string;
  isCommitted: boolean;
}

export const counterFields = [
  "name",
  "email",
  "phone",
  "idNumber",
  "address",
  "statement",
  "evidence",
  "isCommitted",
] as const;
export type CounterField = (typeof counterFields)[number];

/** Hồ sơ phản đối theo mục 4.2. */
export function getCounterErrors(
  draft: CounterDraft,
): Partial<Record<CounterField, string>> {
  const errors: Partial<Record<CounterField, string>> =
    getIdentityErrors(draft);
  const statementError = getTextError(
    draft.statement,
    "Nói rõ vì sao bạn được phép chia sẻ.",
  );
  if (statementError !== undefined) errors.statement = statementError;
  const evidenceError = getEvidenceError(
    draft.evidence,
    "Thêm chứng cứ bạn được phép chia sẻ.",
  );
  if (evidenceError !== undefined) errors.evidence = evidenceError;
  if (!draft.isCommitted) {
    errors.isCommitted = "Cần xác nhận bạn chịu trách nhiệm về phản đối này.";
  }
  return errors;
}
