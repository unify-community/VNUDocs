# Phát hành VNUDocs

## Kiểm tra và Preview

Mỗi pull request và mỗi lần push lên `main` chạy CI trên Node 26 với PostgreSQL 18 tạm. CI kiểm tra TypeScript, ESLint, theme, toàn bộ test, build và quét dữ liệu mẫu qua postbuild.

Pull request nội bộ qua CI sẽ có URL Preview trong phần Summary của GitHub Actions. Pull request từ fork và Dependabot chỉ chạy kiểm tra. Để tạo Preview cho `main`, chọn **Actions → CI → Run workflow → main**. Không dùng workflow Production để thử Preview.

Mỗi lần chạy tạo một nhánh Neon riêng, tự hết hạn sau 24 giờ trong dự án VNUDocs-Preview ở Singapore. Nhánh gốc chỉ có schema và danh mục từ seed. Không nhập dữ liệu cá nhân, khóa Google hay khóa R2 production vào Preview. Sau 24 giờ, tạo Preview mới nếu cần kiểm tra tiếp. Deployment Vercel cũ không tự bị xóa khi nhánh Neon hết hạn.

## Phát hành thủ công

1. Mở lần chạy CI do **push** mới nhất trên `main`. Chờ thành công và sao chép SHA 40 ký tự trong Summary.
2. So sánh `src/db/migrations` với phiên bản đang chạy. Nếu có thay đổi, kiểm tra trên Preview, chuẩn bị phương án phục hồi rồi áp dụng migration tương thích với phiên bản hiện tại bằng quy trình quản trị Neon riêng. Workflow không ghi vào schema production.
3. Chọn **Actions → Production → Run workflow**, chọn `main`, dán SHA, xác nhận tình trạng migration và đồng ý phát hành. Mỗi lần chạy lại phải xác nhận mới. Nếu `main` thay đổi, kiểm tra lại CI của SHA mới.
4. Kiểm tra kết quả `/api/health`, trang chủ, chuyển hướng www, Google OAuth, một tệp R2 và lỗi mới trên Sentry. Nếu health check thất bại sau deploy, bản mới có thể đã phục vụ người dùng. Kiểm tra cả Vercel Firewall nếu gặp 429. Không tắt bảo vệ để thử.
5. Khi cần hoàn tác, vào Vercel → vnudocs → Deployments, chọn bản production tốt gần nhất tương thích schema hiện tại và dùng Instant Rollback. Kiểm tra lại health và Sentry. Rollback ứng dụng không hoàn tác dữ liệu Neon hay R2.

## Quyền và khóa

GitHub Actions Secrets gồm `NEON_PREVIEW_API_KEY` chỉ cho dự án Preview và `VERCEL_TOKEN` chỉ cho dự án Vercel vnudocs. Khi thay khóa, cập nhật secret, thử Preview rồi thu hồi khóa cũ. Không bật tự động deploy từ Git trên Vercel vì sẽ có đường phát hành ngoài bước xác nhận.

Người có quyền ghi có thể chạy workflow thủ công và sửa workflow để sử dụng secret cấp kho. Chỉ cấp quyền ghi cho người tin cậy. Bước xác nhận trong workflow không bắt buộc người duyệt thứ hai. Nếu cần tách người duyệt, dùng môi trường được bảo vệ có required reviewers khi gói GitHub hỗ trợ.
