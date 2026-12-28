import { formatDateTime } from "@/lib/format";
import {
  getCounterDeadlineOf,
  getRestoreDeadline,
  isAuthorityCase,
  type TakedownRecord,
} from "@/lib/takedown";

interface TimelineStep {
  title: string;
  detail: string;
  isDone: boolean;
}

const outcomes = {
  restored: "Đã khôi phục",
  removed: "Đã gỡ hẳn",
  dismissed: "Yêu cầu không được chấp nhận",
} as const;

function getSteps(record: TakedownRecord): TimelineStep[] {
  const { track, status, receivedAt, dueAt, hiddenAt, resolvedAt } = record;
  const steps: TimelineStep[] = [
    {
      title: "Nhận yêu cầu",
      detail: formatDateTime(receivedAt),
      isDone: true,
    },
  ];
  if (hiddenAt !== null) {
    steps.push({
      title: "Tạm ẩn tài liệu",
      detail: formatDateTime(hiddenAt),
      isDone: true,
    });
  } else if (status === "received") {
    steps.push({
      title: isAuthorityCase(record)
        ? "Kiểm tra và gỡ hẳn"
        : "Kiểm tra và tạm ẩn",
      detail:
        dueAt === null
          ? "Làm ngay sau khi kiểm tra"
          : `Chậm nhất ${formatDateTime(dueAt)}`,
      isDone: false,
    });
  }

  const deadline = getCounterDeadlineOf(record);
  if (record.counteredAt !== null) {
    steps.push({
      title: "Người đăng gửi phản đối",
      detail: formatDateTime(record.counteredAt),
      isDone: true,
    });
  } else if (track === "B" && deadline !== null) {
    steps.push({
      title: "Hạn gửi phản đối",
      detail: formatDateTime(deadline),
      isDone: resolvedAt !== null,
    });
  }

  let result = "Chưa có";
  if (status in outcomes && resolvedAt !== null) {
    const outcome = outcomes[status as keyof typeof outcomes];
    result = `${outcome}, ${formatDateTime(resolvedAt)}`;
  } else if (record.counteredAt !== null) {
    result = `Phản đối hợp lệ thì khôi phục chậm nhất ${formatDateTime(getRestoreDeadline(record.counteredAt))}`;
  }
  steps.push({
    title: "Kết quả",
    detail: result,
    isDone: resolvedAt !== null,
  });
  return steps;
}

/** Tiến trình của một hồ sơ, dùng chung cho người đăng và quản trị viên. */
export function TakedownTimeline({ record }: { record: TakedownRecord }) {
  return (
    <ol className="case-timeline">
      {getSteps(record).map(({ title, detail, isDone }) => (
        <li key={title} data-done={isDone || undefined}>
          <span className="case-step">{title}</span>
          <span className="case-step-detail">{detail}</span>
        </li>
      ))}
    </ol>
  );
}
