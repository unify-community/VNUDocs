import { describe, expect, it } from "vitest";
import { getCaseEmail } from "./case-email";
import type { TakedownRecord } from "./takedown";

const record: TakedownRecord & { id: string; title: string } = {
  id: "ho-so",
  title: "Đề & đáp án",
  documentId: "tai-lieu",
  track: "B",
  requesterType: "rights_holder",
  status: "hidden",
  receivedAt: "2027-06-18T09:00:00+07:00",
  dueAt: null,
  hiddenAt: "2027-06-19T09:00:00+07:00",
  counterDeadlineAt: "2027-07-02T23:59:59+07:00",
  counteredAt: null,
  counterRejection: null,
  resolvedAt: null,
};
const read = (
  change: Partial<TakedownRecord>,
  party: "requester" | "uploader",
  to: string | null = "a@example.com",
) => {
  const mail = getCaseEmail(
    { ...record, ...change },
    { party, to, origin: "https://vnudocs.test" },
  );
  return mail === null ? null : new URL(mail).searchParams.get("body");
};

describe("getCaseEmail", () => {
  it("tạm ẩn thì chỉ người đăng nhận đường dẫn phản đối", () => {
    const link = "https://vnudocs.test/library/disputes/ho-so";
    expect(read({}, "uploader")).toContain(link);
    expect(read({}, "requester")).not.toContain(link);
  });

  it("giữ nguyên dấu và ký tự đặc biệt trong tên tài liệu", () => {
    expect(read({}, "uploader")).toContain("“Đề & đáp án”");
  });

  it("địa chỉ lạ không chèn thêm được người nhận hay tiêu đề", () => {
    const mail = getCaseEmail(record, {
      party: "requester",
      to: "a@example.com?bcc=b@example.com",
      origin: "",
    });
    expect(new URL(mail ?? "").searchParams.has("bcc")).toBe(false);
  });

  it("lý do bác phản đối chỉ gửi cho người đăng", () => {
    const change = {
      status: "removed",
      counterRejection: "Thiếu giấy",
    } as const;
    expect(read(change, "uploader")).toContain("Thiếu giấy");
    expect(read(change, "requester")).not.toContain("Thiếu giấy");
  });

  it("không có gì để báo thì không soạn thư", () => {
    expect(read({ status: "received" }, "uploader")).toBeNull();
    expect(read({ status: "dismissed" }, "uploader")).toBeNull();
    expect(read({}, "uploader", null)).toBeNull();
  });
});
