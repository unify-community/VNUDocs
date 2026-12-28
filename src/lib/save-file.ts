/** Safari đọc tệp sau khi người dùng bấm đồng ý tải, nên chưa thu hồi địa chỉ ngay. */
const KEEP_URL_MS = 60_000;

/** Lưu một tệp có sẵn trong trình duyệt xuống máy. */
export function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  // Có trình duyệt bỏ qua lần bấm của thẻ chưa nằm trong trang.
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), KEEP_URL_MS);
}
