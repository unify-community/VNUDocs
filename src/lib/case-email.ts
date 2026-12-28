import { formatDateTime } from "./format";
import {
  getCounterDeadlineOf,
  isAuthorityCase,
  type TakedownRecord,
} from "./takedown";

export type CaseParty = "requester" | "uploader";

function getOutcome(
  record: TakedownRecord,
  party: CaseParty,
  disputeUrl: string,
): string[] | null {
  const isUploader = party === "uploader";
  switch (record.status) {
    case "hidden": {
      const deadline = getCounterDeadlineOf(record);
      if (deadline === null) {
        return ["Tài liệu đã được tạm ẩn trong lúc ban quản trị kiểm tra."];
      }
      return isUploader
        ? [
            "Tài liệu đã được tạm ẩn theo một yêu cầu gỡ bỏ vì bản quyền.",
            `Nếu bạn có quyền chia sẻ tài liệu này, bạn gửi phản đối trước ${formatDateTime(deadline)} tại:`,
            disputeUrl,
          ]
        : [
            "Tài liệu đã được tạm ẩn.",
            `Người đăng có thể gửi phản đối tới ${formatDateTime(deadline)}. Ban quản trị sẽ báo bạn kết quả.`,
          ];
    }
    case "restored":
      return ["Ban quản trị đã khôi phục tài liệu và đóng hồ sơ."];
    case "removed":
      return [
        "Ban quản trị đã gỡ hẳn tài liệu và đóng hồ sơ.",
        ...(isUploader && record.counterRejection !== null
          ? [
              `Phản đối của bạn không được chấp nhận: ${record.counterRejection}`,
            ]
          : []),
      ];
    case "dismissed":
      return isUploader
        ? null
        : [
            "Ban quản trị chưa chấp nhận yêu cầu và đã đóng hồ sơ.",
            "Muốn được xem xét lại, bạn gửi hồ sơ mới kèm giấy tờ còn thiếu.",
          ];
    default:
      return null;
  }
}

/**
 * Thư soạn sẵn báo kết quả cho một bên, null khi không có gì cần báo. Thư không
 * nhắc tới thông tin cá nhân của bên kia.
 */
export function getCaseEmail(
  record: TakedownRecord & { id: string; title: string },
  {
    party,
    to,
    origin,
  }: { party: CaseParty; to: string | null; origin: string },
): string | null {
  if (to === null) return null;
  const path = `/library/disputes/${encodeURIComponent(record.id)}`;
  const outcome = getOutcome(record, party, origin + path);
  if (outcome === null) return null;
  const isAuthority = party === "requester" && isAuthorityCase(record);
  const body = [
    isAuthority ? "Kính gửi quý cơ quan," : "Chào bạn,",
    "",
    `Về tài liệu “${record.title}” trên VNUDocs, hồ sơ ${record.id}:`,
    ...outcome,
    "",
    "Ban quản trị VNUDocs",
  ].join("\r\n");
  const subject = `VNUDocs: kết quả xử lý hồ sơ ${record.id}`;
  // Địa chỉ do người lạ nhập nên phải mã hóa, chỉ chừa @ cho mọi phần mềm thư.
  const address = encodeURIComponent(to).replace("%40", "@");
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
