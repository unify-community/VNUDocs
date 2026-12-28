/**
 * Chế độ mẫu, chỉ có ở bản phát triển. Bản production luôn là false, nên các
 * nhánh cần nó bị bỏ khỏi tệp gửi ra trình duyệt.
 */
export const isMockMode =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_MOCK_SESSION === "true";
