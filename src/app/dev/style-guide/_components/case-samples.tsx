import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { TakedownTimeline } from "@/components/takedown/timeline";
import type { TakedownRecord } from "@/lib/takedown";

const chips = [
  { tone: "overdue", label: "Quá hạn 2 ngày" },
  { tone: "urgent", label: "Khẩn cấp, làm ngay" },
  { tone: "near", label: "Còn 20 giờ" },
  { tone: undefined, label: "Còn 10 ngày" },
];

const record: TakedownRecord = {
  documentId: "tai-lieu-mau",
  track: "B",
  requesterType: "rights_holder",
  status: "hidden",
  receivedAt: "2027-06-01T09:00:00+07:00",
  dueAt: null,
  hiddenAt: "2027-06-02T09:00:00+07:00",
  counterDeadlineAt: null,
  counteredAt: null,
  counterRejection: null,
  resolvedAt: null,
};

/** Nhãn độ gấp của khu quản trị và tiến trình của một hồ sơ đang tạm ẩn. */
export function CaseSamples() {
  return (
    <section className="admin-card">
      <VStack gap={5}>
        <Text>Thời điểm dưới đây là ví dụ.</Text>
        <span className="case-chips">
          {chips.map(({ tone, label }) => (
            <span key={label} data-tone={tone} className="admin-chip">
              {label}
            </span>
          ))}
        </span>
        <TakedownTimeline record={record} />
      </VStack>
    </section>
  );
}
