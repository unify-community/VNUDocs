/** Đổi câu báo lỗi thành thuộc tính status của ô nhập Astryx. */
export const toStatus = (message: string | undefined) =>
  message === undefined ? undefined : { type: "error" as const, message };
