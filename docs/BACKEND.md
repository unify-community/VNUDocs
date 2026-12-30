# Kiến trúc VNUDocs

Ứng dụng Next.js App Router dùng chung TypeScript, package.json và thư mục src cho giao diện và API. Mục tiêu nghiệp vụ nằm trong [DEVELOPMENT.md](../DEVELOPMENT.md). Xem [ERD](ERD.md) và [hợp đồng API](API_CONTRACT.md).

~~~mermaid
flowchart LR
    Browser[Trình duyệt] -->|Cookie, JSON| API[Next.js Route Handlers]
    API --> Services[Module nghiệp vụ]
    Services --> Auth[Better Auth]
    Auth --> Google[Google OAuth]
    Auth --> DB[Drizzle ORM]
    Services --> Repositories[Repository từng module]
    Repositories --> DB
    DB --> Neon[(Neon PostgreSQL)]
    Services -->|Ký URL, copy và kiểm tra| R2[(R2 private)]
    Browser -->|PUT tạm, GET ngắn hạn| R2
~~~

## Tổ chức mã nguồn

VNUDocs triển khai dưới dạng một ứng dụng Next.js. Các [Route Handlers](../src/app/api) xử lý HTTP. Sáu module trong [src/modules](../src/modules) dùng chung một cơ sở dữ liệu và giao tiếp bằng lời gọi hàm TypeScript.

| Module | Nghiệp vụ | Route liên quan |
|---|---|---|
| auth | Kiểm tra email Google đã xác minh, domain chính xác và phiên Better Auth | /api/auth/* |
| user | Onboarding, avatar, kiểm tra đồng ý theo phiên bản, trạng thái khóa và vai trò | /api/account, /api/account/avatar*, /api/users/{id}/avatar |
| document | Cấp URL, xác nhận bản sao, tính SHA-256, đếm lượt tải, ghi cam kết và dọn upload dở/tệp rejected quá 30 ngày | /api/upload, /api/upload/{id}/confirm, /api/documents/{id}/download, /api/maintenance |
| search | Môn học, tìm kiếm không dấu, phân trang và hàng chờ của admin | /api/courses, /api/documents |
| report | Kiểm tra và ghi phản ánh cho bài công khai trong một giao dịch | /api/documents/{id}/reports |
| moderation | Duyệt, từ chối, xóa mềm và kiểm tra tranh chấp | PATCH và DELETE /api/documents/{id} |
| notice | Thông báo của web, thông báo của tài khoản, ghi lại ai vào hoặc rời top 5 mỗi ngày qua cron | /api/announcements, /api/account/notices, /api/admin/announcements, /api/maintenance |
| feedback | Thư góp ý kèm ảnh, hộp thư của quản trị viên | /api/feedback, /api/admin/feedback |
| security | Báo cáo an ninh: nhật ký sự kiện, phiên, thao tác quản trị, tự kiểm cấu hình | /api/admin/security |
| visit | Đếm người truy cập mỗi ngày | /api/visit |

Trong mỗi module, `*.schema.ts` xác thực đầu vào bằng Zod, `*.types.ts` định nghĩa kiểu dữ liệu, `*.service.ts` xử lý quyền và nghiệp vụ, `*.repository.ts` thực hiện truy vấn Drizzle hoặc kết nối adapter. Định nghĩa bảng và migration nằm trong [src/db](../src/db). Các tiện ích HTTP, giới hạn tần suất và R2 nằm trong [src/lib/server](../src/lib/server).

Ví dụ khi xác nhận upload, [route](../src/app/api/upload/[id]/confirm/route.ts) đọc UUID, sau đó [service](../src/modules/document/document.service.ts) kiểm tra người đăng và bản sao R2. [Repository](../src/modules/document/document.repository.ts) kiểm tra lại chủ sở hữu, hạn và trạng thái khi cập nhật. Việc chuyển sang pending và ghi cam kết bản quyền diễn ra trong cùng giao dịch. Hai yêu cầu xác nhận đồng thời chỉ có thể ghi thành công một lần.

## Quyền truy cập

| Hành động | Khách | Sinh viên đã hoàn tất hồ sơ | Admin đã hoàn tất hồ sơ |
|---|---|---|---|
| Tìm và tải bài published | Có | Có | Có |
| Đăng và báo cáo | Không | Có | Có |
| Xem pending, duyệt và từ chối | Không | Không | Có |
| Xóa mềm | Không | Bài của mình | Mọi bài |

Tài khoản chưa đồng ý hoặc bị khóa vẫn đọc được nội dung công khai và truy cập hồ sơ. Yêu cầu gỡ đang ở received, hidden hoặc countered sẽ chặn duyệt và xóa. Xóa mềm giữ file gốc. URL đã cấp còn hiệu lực tối đa 60 giây sau khi gỡ.

## Chạy tại thư mục gốc

1. Dùng Node.js 24 và chạy **npm ci**. Sao chép .env.example thành .env.local. Next.js tự đọc file này. Với CLI bên dưới, dùng Node nạp biến môi trường từ file.
2. Trỏ DATABASE_URL tới Neon pooled URL và DATABASE_URL_DIRECT tới kết nối trực tiếp cùng database trống, có quyền bật pg_trgm và unaccent. Migration này dành cho database mới. Nếu đã chạy bản Java trên một database khác, cần chuyển dữ liệu riêng.
3. Đặt BETTER_AUTH_SECRET ngẫu nhiên tối thiểu 32 byte, BETTER_AUTH_URL bằng origin ứng dụng. Điền GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET. Đăng ký callback ở Google theo mẫu http://localhost:3000/api/auth/callback/google. Cấu hình ALLOWED_EMAIL_DOMAINS bằng danh sách domain chính xác, cách nhau bằng dấu phẩy.
4. Điền các biến R2 trong file mẫu. Bucket riêng cần quyền đọc, ghi, copy và xóa của dịch vụ. CORS cho phép origin FE dùng PUT và GET với Content-Type. Đặt lifecycle xóa tmp/ sau một ngày để dọn cả các lần PUT lại sau khi xác nhận. Vercel Cron gọi /api/maintenance lúc 02:00 UTC mỗi ngày, dọn bộ đếm hết hạn, tối đa 100 bản upload bỏ dở quá 24 giờ và tệp của tài liệu `rejected` quá 30 ngày, đồng thời đăng lại bài còn ẩn dù mọi hồ sơ gỡ bỏ đã đóng và bên yêu cầu bị bác. Đặt CRON_SECRET riêng.
5. Chạy lần lượt

~~~sh
node --env-file=.env.local node_modules/drizzle-kit/bin.cjs migrate
node --env-file=.env.local --import tsx src/db/seed.ts
npm run dev
~~~

Danh mục trường được quản lý bằng seed và migration. Khi thêm trường, cập nhật mã, tên và nhãn trong [labels.ts](../src/lib/labels.ts), kiểu `School` trong [types.ts](../src/lib/types.ts) và logo tương ứng, rồi chạy lại lệnh seed ở trên. Khi đổi tên, cập nhật nhãn và tạo migration đổi tên theo mã trường. Seed bỏ qua mã đã có nên không tự đồng bộ tên mới. Giữ nguyên mã để bảo toàn liên kết với hồ sơ và môn học.

Sau lần đăng nhập đầu, quản trị viên DB cấp role admin cho đúng bản ghi users đã xác minh. Client không được tự đặt role. NEXT_PUBLIC_MOCK_SESSION=true chỉ bật bộ chuyển vai trò giao diện trong môi trường development. API luôn kiểm tra phiên thật.

## Kiểm thử và giới hạn

Chạy **npm run typecheck**, **npm run lint**, **npm test**, **npm run build**. Trên Windows có PostgreSQL trong PATH, chạy **./test-local.ps1** từ gốc để có thêm bài test tích hợp với database tạm. Test dùng cookie Better Auth ký bằng khóa thử, pg thay cho kết nối Neon và AWS SDK ký URL bằng thông tin giả. Không có kết nối tới Google hay R2 thật trong bài test.

Module interaction xử lý vote, bookmark, yêu cầu tài liệu và xếp hạng. Điểm tính trực tiếp từ bài published và phiếu hợp lệ. Tài khoản bị khóa vĩnh viễn không đóng góp phiếu cho đến khi được mở khóa. Module report quản lý hàng đợi báo cáo. Module moderation duyệt, từ chối, ẩn, khôi phục và gỡ bài. Module takedown quản lý biểu mẫu `/takedown` công khai (Luồng A/B), hàng đợi admin (tính hạn 10 ngày làm việc cho luồng B), hồ sơ tranh chấp và phản đối của người đăng. Module admin quản lý overview, chế tài 3 mức (`user_sanctions`), gỡ avatar vi phạm, môn học và tên viết tắt (`aliases`) và danh sách môn thiếu. Rút đồng ý ghi thêm sự kiện withdrawn trong consent_logs, ẩn avatar công khai và tắt tham gia bảng xếp hạng. Xóa tài khoản hỗ trợ `delete`/`anonymize`, tự ẩn bảo toàn tài liệu đang tranh chấp và giữ `consent_logs` (`user_id = NULL`). Tài khoản đang bị khóa mà tự xóa thì lệnh khóa được giữ trong `retained_locks` theo mã băm HMAC của email (khóa là BETTER_AUTH_SECRET, đổi secret thì mất tác dụng) và được áp lại lúc lập hồ sơ nếu email đó đăng ký lại; khóa tạm hết hạn thì cron dọn. Cron `/api/maintenance` dọn thêm `sessions` hết hạn quá 90 ngày và `verifications` cũ. Cron cũng xóa tệp của bài đã gỡ mà lần xóa ngay bị lỗi hoặc phải chờ đóng hồ sơ gỡ bỏ. `document_downloads` ghi tài khoản nào đã được tính lượt tải cho tài liệu nào. Token Google không được lưu: hook của Better Auth đặt ba cột token của `accounts` thành NULL. CSP nằm ở `src/lib/content-security-policy.ts`, thêm dịch vụ ngoài thì phải khai báo ở đó.

Phần backend MVP đã hoàn thiện đầy đủ; gửi email thông báo tự động (takedown/khiếu nại) cần cấu hình nhà cung cấp email bên ngoài khi sẵn credential. Các API mới chưa nối hết vào màn hình FE.
