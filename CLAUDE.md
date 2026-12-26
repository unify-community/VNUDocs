@AGENTS.md

# Quy tắc dự án VNUDocs

- Stack: Next.js App Router, TypeScript strict, Tailwind v4, Astryx.
- Đọc `DESIGN.md` trước khi làm giao diện.
- Ưu tiên component Astryx. Tailwind dùng cho bố cục. Không viết hex hay px cứng trong trang, dùng token.
- Màu và font chỉ sửa trong `src/themes/vnudocs/vnudocsTheme.ts`, rồi chạy `npm run theme:build`. Không sửa tay các file sinh ra cùng thư mục.
- Mọi chữ trên giao diện là tiếng Việt, font phải đủ dấu.
- Không emoji trong code, comment, giao diện.
- Không commit, không push; người dùng tự làm.
- Phạm vi theo `docs/FEATURES_AND_SCREENS.md`, Stage 1. Không có bình luận, không có đánh giá giảng viên.
- Khách được tìm, xem, tải; chỉ tính năng đóng góp mới cần đăng nhập.
- Dữ liệu mẫu phải ghi rõ là mẫu, không bịa số liệu thật.
