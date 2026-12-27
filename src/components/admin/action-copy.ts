import type { ButtonProps } from "@astryxdesign/core/Button";
import type { TakedownAction, TakedownRecord } from "@/lib/takedown";

interface ActionCopy {
  label: string;
  /** Câu báo sau khi làm xong. */
  done: string;
  variant?: ButtonProps["variant"];
  /** Có thì phải hỏi lại, vì hồ sơ đóng luôn và không mở lại được. */
  confirm?: { title: string; body: string };
}

/** Chữ trên nút và trong cửa sổ hỏi lại của từng việc với hồ sơ gỡ bỏ. */
export function getActionCopy(
  action: TakedownAction,
  { track }: Pick<TakedownRecord, "track">,
): ActionCopy {
  switch (action) {
    case "hide":
      return {
        label: track === "A" ? "Ẩn ngay" : "Tạm ẩn",
        done: "Đã tạm ẩn tài liệu",
        variant: "primary",
      };
    case "dismiss":
      return {
        label: track === "A" ? "Bác yêu cầu" : "Bác vì hồ sơ thiếu",
        done: "Đã bác yêu cầu",
        confirm: {
          title: "Bác yêu cầu này?",
          body: "Hồ sơ đóng lại và tài liệu giữ nguyên. Bên yêu cầu muốn xem xét lại thì phải gửi hồ sơ mới.",
        },
      };
    case "restore":
      return {
        label: "Khôi phục",
        done: "Đã khôi phục tài liệu",
        variant: "primary",
        confirm: {
          title: "Khôi phục tài liệu?",
          body: "Tài liệu hiện lại với mọi người và hồ sơ đóng lại.",
        },
      };
    case "remove":
      return {
        label: "Gỡ hẳn",
        done: "Đã gỡ hẳn tài liệu",
        variant: "destructive",
        confirm: {
          title: "Gỡ hẳn tài liệu?",
          body: "Tài liệu biến mất với mọi người, điểm của nó bị trừ hết và không khôi phục được. Hồ sơ vẫn được lưu.",
        },
      };
  }
}
