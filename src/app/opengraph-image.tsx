import { Logo } from "@/components/site/logo";
import {
  createShareImage,
  shareImageSize,
} from "@/components/share/share-image";

export const alt = "VNUDocs, kho tài liệu học tập mở cho mọi người";
export const size = shareImageSize;
export const contentType = "image/png";

/** Ảnh của trang chủ, và của mọi trang không có ảnh riêng. */
export default function HomeShareImage() {
  return createShareImage({
    title: "Kho tài liệu học tập mở cho mọi người",
    detail: "Tìm, xem và tải xuống không cần đăng nhập.",
    illustration: <Logo />,
    illustrationSize: { width: 288, height: 272 },
    isLogo: true,
  });
}
