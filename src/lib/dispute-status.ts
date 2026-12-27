import { formatDateTime } from "./format";
import {
  canCounter,
  getCounterDeadlineOf,
  getRemaining,
  getRestoreDeadline,
  isAuthorityCase,
  type TakedownRecord,
} from "./takedown";
import type { IsoDateTime } from "./types";

export interface DisputeStatus {
  title: string;
  detail: string;
  /** Đang chờ người đăng làm việc gì đó, nên thẻ được làm nổi. */
  isUrgent: boolean;
}

/** Điều người đăng cần biết ở từng trạng thái của hồ sơ. */
export function getDisputeStatus(
  record: TakedownRecord,
  now: IsoDateTime,
): DisputeStatus {
  const { track, status, dueAt, counteredAt, counterRejection, resolvedAt } =
    record;
  const isAuthority = isAuthorityCase(record);
  const closedAt = resolvedAt === null ? "" : formatDateTime(resolvedAt);
  const say = (title: string, detail: string, isUrgent = false) => ({
    title,
    detail,
    isUrgent,
  });

  switch (status) {
    case "received":
      if (isAuthority) {
        return say(
          "Đang chờ xử lý",
          `Yêu cầu này của cơ quan nhà nước, phải xử lý trong 24 giờ${dueAt === null ? "" : `, chậm nhất ${formatDateTime(dueAt)}`}. Yêu cầu hợp lệ thì tài liệu bị gỡ hẳn, không qua bước phản đối.`,
        );
      }
      return say(
        "Đang chờ xử lý",
        track === "A"
          ? "Ban quản trị đang kiểm tra yêu cầu khẩn cấp. Nếu đúng là vi phạm, tài liệu bị ẩn ngay."
          : `Ban quản trị đang kiểm tra hồ sơ${dueAt === null ? "" : `, chậm nhất ${formatDateTime(dueAt)}`}. Tài liệu bị tạm ẩn thì bạn mới gửi phản đối được.`,
      );
    case "countered":
      return say(
        "Đã gửi phản đối",
        counteredAt === null
          ? "Tài liệu được khôi phục trong 72 giờ nếu phản đối hợp lệ."
          : `Gửi lúc ${formatDateTime(counteredAt)}. Phản đối hợp lệ thì tài liệu được khôi phục trong 72 giờ, chậm nhất ${formatDateTime(getRestoreDeadline(counteredAt))}. Không hợp lệ thì tài liệu bị gỡ hẳn sau khi hết hạn phản đối, kèm lý do.`,
      );
    case "restored":
      return say(
        "Đã khôi phục",
        `Tài liệu hiện lại với mọi người từ ${closedAt}.`,
      );
    case "removed":
      return say(
        "Đã gỡ hẳn",
        [
          `Tài liệu bị gỡ lúc ${closedAt}${isAuthority ? " theo yêu cầu của cơ quan nhà nước" : ""} và không khôi phục được.`,
          "Điểm của tài liệu không còn được tính.",
          counterRejection === null
            ? null
            : `Phản đối không được chấp nhận: ${counterRejection}`,
        ]
          .filter(Boolean)
          .join(" "),
      );
    case "dismissed":
      return say(
        "Yêu cầu không được chấp nhận",
        `Hồ sơ đóng lúc ${closedAt}. Tài liệu của bạn không bị ảnh hưởng.`,
      );
    case "hidden":
  }

  if (isAuthority) {
    return say(
      "Tạm ẩn theo yêu cầu của cơ quan nhà nước",
      "Loại này không qua bước phản đối. Ban quản trị sẽ gỡ hẳn hoặc khôi phục trong 24 giờ từ lúc nhận yêu cầu.",
    );
  }
  if (track === "A") {
    return say(
      "Tạm ẩn khẩn cấp",
      "Tài liệu bị ẩn vì có thể lộ đề bảo mật, lộ thông tin cá nhân hoặc chứa mã độc. Loại này không qua bước phản đối. Ban quản trị sẽ gỡ hẳn hoặc khôi phục sau khi kiểm tra.",
    );
  }
  const deadline = getCounterDeadlineOf(record);
  if (deadline !== null && canCounter(record, now)) {
    return say(
      getRemaining(deadline, now).label,
      `Hạn gửi phản đối là ${formatDateTime(deadline)}. Quá hạn thì tài liệu bị gỡ hẳn.`,
      true,
    );
  }
  return say(
    "Đã quá hạn phản đối",
    `Hạn là ${deadline === null ? "10 ngày làm việc" : formatDateTime(deadline)}. Không gửi phản đối được nữa, ban quản trị sẽ gỡ hẳn tài liệu.`,
  );
}
