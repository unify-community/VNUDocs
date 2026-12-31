# Phát hành VNUDocs

## Kiểm tra và Preview

Trong **Settings → Secrets and variables → Actions → Variables**, cấu hình các mã định danh sau cho kho triển khai.

| Biến | Giá trị |
| --- | --- |
| `NEON_PROJECT_ID`, `NEON_PARENT_ID` | Dự án Neon dành cho Preview và nhánh gốc chỉ chứa dữ liệu mẫu an toàn |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | Mã nhóm và dự án Vercel dùng cho Preview và production |
| `VERCEL_OWNER_GITHUB_ID` | ID dạng số của tài khoản GitHub liên kết với chủ dự án Vercel |

Chỉ dùng Variables cho mã định danh. Lưu khóa truy cập trong Actions Secrets. CI kiểm tra mã nguồn từ fork mà không cấp khóa triển khai.

Mỗi pull request và mỗi lần push lên `main` chạy CI trên Node 26 với PostgreSQL 18 tạm. CI kiểm tra TypeScript, ESLint, theme, toàn bộ test, build và quét dữ liệu mẫu qua postbuild.

Pull request nội bộ qua CI sẽ có URL Preview trong phần Summary của GitHub Actions. Pull request từ fork và Dependabot chỉ chạy kiểm tra. Để tạo Preview cho `main`, chọn **Actions → CI → Run workflow → main**. Không dùng workflow Production để thử Preview.

Mỗi Preview đủ điều kiện có nhánh Neon riêng trong dự án VNUDocs-Preview ở Singapore. Nhánh tự hết hạn sau 6 giờ tính từ lúc tạo. Nhánh gốc chỉ có schema và danh mục từ seed. Không nhập dữ liệu cá nhân, khóa Google hay khóa R2 production vào Preview.

- Khi Preview lỗi hoặc bị hủy, CI chỉ dọn nhánh của lần thử đó. Nếu job dọn dẹp không chạy được, Neon vẫn tự xóa nhánh khi hết hạn.
- Khi Preview mới thành công, CI dọn các nhánh cũ hơn của cùng PR. Đóng hoặc merge PR sẽ dọn các nhánh tạm còn lại của PR đó.
- Preview chạy tay thành công trên `main` giữ nhánh đến khi hết hạn. Tạo Preview mới nếu cần kiểm tra tiếp. Xóa nhánh Neon không xóa deployment Vercel, nên URL cũ có thể vẫn mở được nhưng các chức năng dùng database sẽ ngừng hoạt động.

## Phát hành thủ công

1. Mở lần chạy CI do **push** mới nhất trên `main`. Chờ thành công và sao chép SHA 40 ký tự trong Summary.
2. So sánh `src/db/migrations` với phiên bản đang chạy. Nếu có thay đổi, kiểm tra trên Preview, chuẩn bị phương án phục hồi rồi áp dụng migration tương thích với phiên bản hiện tại bằng quy trình quản trị Neon riêng. Workflow không ghi vào schema production.
3. Chọn **Actions → Production → Run workflow**, chọn `main`, dán SHA, xác nhận tình trạng migration và đồng ý phát hành. Mỗi lần chạy lại phải xác nhận mới. Nếu `main` thay đổi, kiểm tra lại CI của SHA mới.
4. Kiểm tra kết quả `/api/health`, trang chủ, chuyển hướng www, Google OAuth, một tệp R2 và lỗi mới trên Sentry. Nếu health check thất bại sau deploy, bản mới có thể đã phục vụ người dùng. Kiểm tra cả Vercel Firewall nếu gặp 429. Không tắt bảo vệ để thử.
5. Khi cần hoàn tác, vào Vercel → vnudocs → Deployments, chọn bản production tốt gần nhất tương thích schema hiện tại và dùng Instant Rollback. Kiểm tra lại health và Sentry. Rollback ứng dụng không hoàn tác dữ liệu Neon hay R2.

## Quyền và khóa

GitHub Actions Secrets gồm `NEON_PREVIEW_API_KEY` chỉ cho dự án Preview và `VERCEL_TOKEN` chỉ cho dự án Vercel vnudocs. Khi thay khóa, cập nhật secret, thử Preview rồi thu hồi khóa cũ. Không bật tự động deploy từ Git trên Vercel vì sẽ có đường phát hành ngoài bước xác nhận.

Người có quyền ghi có thể chạy workflow thủ công và sửa workflow để sử dụng secret cấp kho. Chỉ cấp quyền ghi cho người tin cậy. Bước xác nhận trong workflow không bắt buộc người duyệt thứ hai. Nếu cần tách người duyệt, dùng môi trường được bảo vệ có required reviewers khi gói GitHub hỗ trợ.
