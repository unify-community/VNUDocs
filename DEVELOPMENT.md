# Tài Liệu Phát Triển Dự Án: VNUDocs

> **Định vị:** Nền tảng chia sẻ và lưu trữ tài liệu học tập nội bộ dành cho sinh viên **Đại học Quốc gia Hà Nội (VNU)** (bao gồm các trường thành viên như UET, HUS, USSH, UEB, ULIS, UMP, VJU, IS...).
> **Lưu ý pháp lý:** Đây là dự án độc lập do cá nhân sinh viên phát triển, phi thương mại, **không phải kênh chính thức của ĐHQGHN (VNU)**.

---

## 1. Mục tiêu & Phạm vi MVP

### 1.1. Điểm khác biệt cốt lõi
- **Chuẩn hóa theo VNU:** Phân loại tài liệu theo **Trường thành viên / Khoa trực thuộc**, **Mã học phần** (VD: `INT2210`, `MAT1093`, `PHI1006`), **Giảng viên**, và **Kỳ học/Khóa**.
- **Tìm kiếm theo ngôn ngữ sinh viên:** Hỗ trợ tìm không dấu, gõ tắt tên môn quen thuộc (VD: `CTDL`, `MMT`, `HDH`, `OOP`, `Triết`, `GT1`) thông qua bảng `course_aliases`.
- **Xác thực nội bộ VNU:** Chỉ tài khoản email thuộc danh sách domain VNU hợp lệ (cấu hình trong config/env, VD: `@vnu.edu.vn`, `@sv.ussh.edu.vn`...) đã xác minh mới được đăng nhập, upload và tải tài liệu. Hỗ trợ hiển thị ẩn danh/nickname ở giao diện công khai.

### 1.2. Định dạng tài liệu hỗ trợ (MVP)
- **PDF** (tài liệu ôn tập, đề cương, đề thi được phép công bố, slide đã xuất PDF được phép chia sẻ) — xem trực tiếp bằng `PDF.js`.
- **Markdown** (ghi chú ôn tập, tóm tắt kiến thức tự soạn) — render có **sanitize HTML**.
- **Code** (tài liệu tham khảo, code mẫu tự viết không vi phạm liêm chính học thuật) — hiển thị syntax highlighting.
- *Không hỗ trợ PPTX trực tiếp ở MVP để tránh phát sinh dịch vụ convert riêng.*

### 1.3. Tính năng cốt lõi MVP
1. **Đăng nhập & Onboarding:** Google OAuth (kiểm tra danh sách domain VNU), chọn **Trường thành viên / Khoa / Khóa** lần đầu.
2. **Trang Môn học:** Lọc tài liệu theo loại (*Đề thi được phép công bố*, *Slide PDF*, *Bài tập/Lab*, *Ghi chú tự soạn*).
3. **Upload tài liệu:** Kéo-thả file lên thẳng R2, gắn tag trường/mã môn, loại tài liệu, kỳ học, giảng viên, kèm checkbox cam kết bản quyền cho từng tài liệu. Giai đoạn đầu mặc định duyệt trước khi hiển thị (`pending` $\rightarrow$ `published`).
4. **Trình xem tài liệu:** Xem PDF/Markdown/Code trực tiếp trên web + nút tải xuống.
5. **Tương tác, Cài đặt & Kiểm duyệt:** Upvote/Downvote, Bookmark, trang **Cài đặt tài khoản** (xem, sửa, xóa tài khoản, rút đồng ý), nút **Báo cáo (Report)** và trang **Admin duyệt/ẩn/gỡ bài**.
   - *Tạm ẩn tính năng **Bình luận** công khai ở giai đoạn MVP để giảm rủi ro bị xếp loại là mạng xã hội (theo NĐ 147/2024/NĐ-CP).*

---

## 2. Tech Stack Chính Thức

| Thành phần | Công nghệ / Dịch vụ | Ghi chú triển khai |
| :--- | :--- | :--- |
| **Web & API** | **Next.js (App Router)** + TypeScript + Tailwind CSS | Kiến trúc fullstack chuẩn. |
| **Xem tài liệu** | **PDF.js** + Markdown Renderer + Code Highlighter | Sanitize HTML khi render Markdown. |
| **Xác thực (Auth)** | **Better Auth** (Google OAuth) | Kiểm tra ở server: `email_verified === true` và domain nằm trong danh sách cấu hình. |
| **Database** | **PostgreSQL** (**Neon**) | Gói free 1GB, 100 CU-giờ/tháng; tránh ping DB liên tục. |
| **ORM** | **Drizzle ORM** *(hoặc Prisma)* | Dễ migrate/chuyển sang VPS sau này. |
| **Tìm kiếm** | **Postgres Full-Text Search** (`unaccent` + `pg_trgm`) | Cần hàm bọc `IMMUTABLE` cho `unaccent` để đánh index. |
| **File Storage** | **Cloudflare R2 (Private Bucket)** + `@aws-sdk/client-s3` | Dùng Presigned URL ngắn hạn; cấu hình CORS; không mở public bucket. |
| **Hosting & DDoS** | **Vercel** (gói Hobby) | Phi thương mại; Vercel đã có chống DDoS tự động, upload thẳng lên R2 (né giới hạn 4.5MB body). |
| **Domain & DNS** | `*.vercel.app` $\rightarrow$ **`.id.vn`** + **Cloudflare DNS (DNS Only)** | **Bỏ Cloudflare Proxy** (chỉ dùng DNS Only) theo khuyến nghị của Vercel; đăng ký `.id.vn` sau **1/1/2027** (free 3 năm cho công dân 18–23 tuổi). |
| **Vận hành** | **Sentry** + **GitHub Actions (`pg_dump`)** | Tắt gửi dữ liệu cá nhân (PII) sang Sentry; backup DB mã hóa, đặt hạn xóa và test khôi phục; có phương án sao lưu R2. |

---

## 3. Các Luồng Kỹ Thuật Quan Trọng

### 3.1. Luồng Xác thực & Đồng ý Pháp lý
1. Người dùng bấm đăng nhập bằng Google thông qua **Better Auth**.
2. Server kiểm tra bắt buộc:
   - `email_verified === true`
   - **So khớp domain chính xác:** Tách phần sau `@` và so sánh bằng (`===`) với danh sách domain VNU được cấu hình (không dùng `endsWith` để tránh giả mạo kiểu `evilvnu.edu.vn`).
3. Lần đầu đăng nhập (Onboarding):
   - Chọn **Trường thành viên / Khoa** thuộc ĐHQGHN.
   - Hiển thị **2 ô checkbox tách biệt** (không tick sẵn): (1) Đồng ý *Điều khoản sử dụng* và (2) Đồng ý *Xử lý dữ liệu cá nhân* (theo Luật BVDLCN 91/2025/QH15 & NĐ 356/2025/NĐ-CP).
   - Lưu bằng chứng vào bảng `consent_logs` (`user_id`, `document_id` nullable, `doc_type`, `version`, `purpose`, `action`, `created_at`). **Không** cấu hình `ON DELETE CASCADE` từ `users` sang `consent_logs`.
   - **Chặn API khi chưa đồng ý:** Kiểm tra consent ở server cho mọi API; hỏi lại khi đổi phiên bản điều khoản; tự dọn các tài khoản bỏ dở onboarding.

### 3.2. Luồng Upload File (Client $\rightarrow$ `tmp/` R2 $\rightarrow$ Key chính thức)
1. Client gửi metadata (tên file, dung lượng, MIME type, mã môn, cam kết bản quyền...) lên Next.js API.
2. Server validate bằng **Zod** (kiểm tra định dạng cho phép, giới hạn dung lượng tối đa VD: 25MB) và kiểm tra **Rate Limit** (lưu ở Postgres/Redis).
3. Server tạo **Presigned Put URL** (hết hạn sau vài phút) trỏ vào thư mục tạm **`tmp/`** trên R2, **ký cả `Content-Type` và `Content-Length`** vào URL.
4. Client upload file trực tiếp lên `tmp/` trên R2 (không đi qua Vercel Function).
5. Upload xong, Client gọi API xác nhận:
   - Server kiểm tra quyền sở hữu object key, **copy file từ `tmp/` sang key chính thức** (nơi client không có quyền ghi để tránh bị ghi đè sau khi kiểm tra), rồi kiểm tra trên bản chép đó:
     - **Với PDF:** Kiểm tra dung lượng và **magic bytes**.
     - **Với Markdown / Code:** Kiểm tra đuôi file hợp lệ, giải mã **UTF-8** được; khi trả về để xem/tải phải dùng `text/plain` hoặc ép tải xuống, không để trình duyệt chạy như HTML.
   - Lưu metadata với `status = 'pending'` (chờ duyệt) và ghi `consent_logs` gắn với `document_id`. Tự động dọn dẹp các file trong `tmp/` hoặc trạng thái `uploading` bị bỏ dở.

### 3.3. Luồng Xem & Tải File (Private Bucket)
1. Người dùng đã đăng nhập yêu cầu xem/tải tài liệu (`status = 'published'`).
2. Server kiểm tra session hợp lệ và **Rate Limit lượt tải** (lưu ở Postgres/Redis), sau đó tạo **Presigned Get URL** ngắn hạn từ R2.
3. Trình duyệt dùng URL tạm thời này để tải/hiển thị PDF qua `PDF.js`.

---

## 4. Bảo mật, Pháp lý & Kiểm duyệt

- **Validation & Sanitization:**
  - Validate toàn bộ API input bằng **Zod**.
  - Tuyệt đối không render HTML thô trong Markdown nếu chưa qua thư viện sanitize (chống XSS).
- **Rate Limiting:**
  - Lưu bộ đếm ở **Postgres hoặc Redis** (không lưu trong bộ nhớ serverless), giới hạn cả **lượt upload** và **lượt tải** theo từng `user_id`.
- **Quy chuẩn nội dung nghiêm ngặt:**
  - Chỉ cho đăng đề thi khi giảng viên/đơn vị đào tạo cho phép hoặc đã công bố công khai.
  - Cấm tuyệt đối đề thi HSA (kể cả chép lại theo trí nhớ), đề thi đang diễn ra, giáo trình scan nguyên cuốn và code lab vi phạm liêm chính học thuật.
- **Quy trình Takedown (Ẩn trước, xóa sau):**
  - Mọi tài liệu đều có nút **Report**; công khai trang `/takedown`, bảng `takedown_requests` lưu đầy đủ: giờ nhận, giờ ẩn, phản đối, kết quả.
  - **Mốc xử lý:** Cơ quan thẩm quyền yêu cầu thì xử lý trong **24 giờ**; chủ thể quyền yêu cầu thì tạm ẩn chậm nhất **72 giờ**, thông báo cho người đăng để tiếp nhận phản đối (kiểm tra mốc 10 ngày làm việc theo bản NĐ 17 đã sửa) và **khôi phục trong 72 giờ** khi phản đối có chứng cứ.
- **Dữ liệu cá nhân (Luật 91/2025/QH15 & NĐ 356/2025/NĐ-CP):**
  - Công khai trang `/privacy` nêu rõ danh tính người vận hành, bên nhận dữ liệu & máy chủ ở nước ngoài (Vercel, Neon, R2, **Google**, **Sentry** — đã tắt gửi PII), quyền xem/sửa/xóa/rút đồng ý và thời hạn: **phản hồi 2 ngày làm việc, xem/sửa 10 ngày, rút đồng ý 15 ngày, xóa 20 ngày**.
  - Trang **Cài đặt tài khoản** cho phép xóa tài khoản (xóa thông tin cá nhân, session, liên kết Google; cho chọn xóa hoặc ẩn danh tài liệu; chỉ giữ bằng chứng consent và takedown tối thiểu có thời hạn).

---

## 5. Lộ Trình Triển Khai

- **Giai đoạn 1 — Pháp lý, Khởi tạo & Auth:**
  - Hỏi luật sư xác nhận rủi ro giấy phép mạng xã hội (NĐ 147/2024/NĐ-CP) và nghĩa vụ **hồ sơ đánh giá tác động / chuyển dữ liệu xuyên biên giới** (Luật 91/2025/QH15, hạn nộp 60 ngày từ ngày đầu xử lý dữ liệu).
  - Setup Next.js + TypeScript + Tailwind, kết nối Neon + Drizzle, tích hợp Better Auth (Google OAuth + danh sách domain VNU) và luồng Onboarding + `consent_logs`.
- **Giai đoạn 2 — Database Schema & Dữ liệu Môn học:**
  - Thiết kế đầy đủ schema: `users` (có `role` phân quyền admin), `consent_logs` (có `document_id`, không cascade delete theo `users`), `schools`, `courses`, `course_aliases`, `documents` (`uploading`/`pending`/`published`/`hidden`/`removed`), `votes`, `bookmarks`, `reports`, `takedown_requests`.
  - Bật `unaccent` (kèm hàm bọc `IMMUTABLE`) + `pg_trgm`, seed danh sách trường thành viên & môn học VNU.
- **Giai đoạn 3 — Storage & Viewer:**
  - Cấu hình R2 Private Bucket + CORS, làm luồng Upload chặt chẽ qua Presigned URL (ký `Content-Type`/`Content-Length`, check magic bytes, dọn file dở) và trình xem `PDF.js` / Markdown / Code.
- **Giai đoạn 4 — Khai thác, Cài đặt & Kiểm duyệt:**
  - Làm tìm kiếm, Upvote, Bookmark, trang **Cài đặt tài khoản** (xem/sửa/xóa/rút đồng ý), nút Report, trang Admin duyệt bài (`pending` $\rightarrow$ `published`) & xử lý Takedown, cùng 4 trang pháp lý (`/terms`, `/privacy`, `/takedown`, `/guidelines`).
- **Giai đoạn 5 — Hoàn thiện & Launch:**
  - Gắn Sentry (tắt PII), Rate Limit (Postgres/Redis), thiết lập backup `pg_dump` (GitHub Actions, mã hóa, test khôi phục) + sao lưu R2, seed 10–15 môn hot nhất VNU bằng tài liệu hợp lệ và mở chạy thử nghiệm.
