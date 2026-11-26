# Tài Liệu Phát Triển Dự Án: VNUDocs

> **Định vị:** Nền tảng chia sẻ và lưu trữ tài liệu học tập nội bộ dành cho sinh viên **Đại học Quốc gia Hà Nội (VNU)** (bao gồm các trường thành viên như UET, HUS, USSH, UEB, ULIS, UMP, VJU, IS...), lấy cảm hứng từ StuDocu nhưng tối ưu theo cấu trúc môn học VNU và không paywall.

---

## 1. Mục tiêu & Phạm vi MVP

### 1.1. Điểm khác biệt cốt lõi
- **Chuẩn hóa theo VNU:** Phân loại tài liệu theo **Trường thành viên / Khoa trực thuộc**, **Mã học phần** (VD: `INT2210`, `MAT1093`, `PHI1006`), **Giảng viên**, và **Kỳ học/Khóa**.
- **Tìm kiếm theo ngôn ngữ sinh viên:** Hỗ trợ tìm không dấu, gõ tắt tên môn quen thuộc (VD: `CTDL`, `MMT`, `HDH`, `OOP`, `Triết`, `GT1`).
- **Xác thực nội bộ VNU:** Chỉ tài khoản email `@vnu.edu.vn` đã xác minh mới được đăng nhập, upload và tải tài liệu. Hỗ trợ hiển thị ẩn danh/nickname ở giao diện công khai.

### 1.2. Định dạng tài liệu hỗ trợ (MVP)
- **PDF** (đề thi, đề cương, tài liệu scan, slide đã xuất PDF) — xem trực tiếp bằng `PDF.js`.
- **Markdown** (ghi chú ôn tập, tóm tắt kiến thức) — render có **sanitize HTML**.
- **Code** (bài lab, code mẫu) — hiển thị syntax highlighting.
- *Không hỗ trợ PPTX trực tiếp ở MVP để tránh phát sinh dịch vụ convert riêng.*

### 1.3. Tính năng cốt lõi MVP
1. **Đăng nhập & Onboarding:** Google OAuth (`@vnu.edu.vn`), chọn **Trường thành viên / Khoa / Khóa** lần đầu để cá nhân hóa môn học.
2. **Trang Môn học:** Lọc tài liệu theo loại (*Đề thi GK/CK*, *Slide PDF*, *Bài tập/Lab*, *Ghi chú*).
3. **Upload tài liệu:** Kéo-thả file lên thẳng R2, gắn tag trường/mã môn, loại tài liệu, kỳ học, giảng viên.
4. **Trình xem tài liệu:** Xem PDF/Markdown/Code trực tiếp trên web + nút tải xuống.
5. **Tương tác & Kiểm duyệt:** Upvote/Downvote, Bình luận, Bookmark, nút **Báo cáo (Report)** và trang **Admin duyệt/gỡ bài**.

---

## 2. Tech Stack Chính Thức

| Thành phần | Công nghệ / Dịch vụ | Ghi chú triển khai |
| :--- | :--- | :--- |
| **Web & API** | **Next.js (App Router)** + TypeScript + Tailwind CSS | Kiến trúc fullstack chuẩn. |
| **Xem tài liệu** | **PDF.js** + Markdown Renderer + Code Highlighter | Sanitize HTML khi render Markdown. |
| **Xác thực (Auth)** | **Better Auth** (Google OAuth) | Kiểm tra ở server: `email_verified === true` và đuôi `@vnu.edu.vn`. |
| **Database** | **PostgreSQL** (**Neon**) | Gói free 1GB, 100 CU-giờ/tháng; tránh ping DB liên tục. |
| **ORM** | **Drizzle ORM** *(hoặc Prisma)* | Dễ migrate/chuyển sang VPS sau này. |
| **Tìm kiếm** | **Postgres Full-Text Search** (`unaccent` + `pg_trgm`) | Tìm kiếm tiếng Việt không dấu, chịu lỗi gõ sai nhẹ. |
| **File Storage** | **Cloudflare R2 (Private Bucket)** + `@aws-sdk/client-s3` | Dùng Presigned URL ngắn hạn; cấu hình CORS; không mở public bucket. |
| **Hosting** | **Vercel** (gói Hobby) | Phi thương mại; né giới hạn 4.5MB body bằng upload thẳng lên R2. |
| **Domain & DNS** | `*.vercel.app` $\rightarrow$ **`.id.vn`** + **Cloudflare DNS** | Dùng tạm `*.vercel.app`, đăng ký `.id.vn` sau **1/1/2027** (miễn phí 3 năm). |
| **Chống DDoS** | **Cloudflare Proxy** (SSL mode: Full strict) | Chặn DDoS tầng mạng/HTTP; kết hợp Rate Limit ở tầng app. |
| **Vận hành** | **Sentry** + `pg_dump` | Theo dõi lỗi realtime + backup DB định kỳ. |

---

## 3. Các Luồng Kỹ Thuật Quan Trọng

### 3.1. Luồng Xác thực (`@vnu.edu.vn`)
1. Người dùng bấm đăng nhập bằng Google thông qua **Better Auth**.
2. Server kiểm tra bắt buộc:
   - `email_verified === true`
   - `email.endsWith("@vnu.edu.vn")`
3. Nếu hợp lệ, cho phép tạo session. Lần đầu đăng nhập yêu cầu chọn **Trường thành viên / Khoa** thuộc ĐHQGHN.

### 3.2. Luồng Upload File (Client $\rightarrow$ R2 trực tiếp)
1. Client gửi metadata (tên file, dung lượng, MIME type, mã môn...) lên Next.js API.
2. Server validate bằng **Zod** (kiểm tra định dạng cho phép, giới hạn dung lượng tối đa VD: 25MB) và kiểm tra **Rate Limit** của user.
3. Server tạo **Presigned Put URL** (hết hạn sau vài phút) từ Cloudflare R2 trả về cho Client.
4. Client upload file trực tiếp lên R2 bằng URL đó (không đi qua Vercel Function).
5. Upload xong, Client gọi API xác nhận để server lưu metadata vào PostgreSQL (và kiểm tra lại thông tin file trên R2 nếu cần).

### 3.3. Luồng Xem & Tải File (Private Bucket)
1. Người dùng đã đăng nhập yêu cầu xem/tải tài liệu.
2. Server kiểm tra session hợp lệ, sau đó tạo **Presigned Get URL** ngắn hạn từ R2.
3. Trình duyệt dùng URL tạm thời này để tải/hiển thị PDF qua `PDF.js`. Người ngoài VNU không có link vĩnh viễn để truy cập trực tiếp.

---

## 4. Bảo mật, Kiểm duyệt & Vận hành

- **Validation & Sanitization:**
  - Validate toàn bộ API input bằng **Zod**.
  - Tuyệt đối không render HTML thô trong Markdown nếu chưa qua thư viện sanitize (chống XSS).
- **Rate Limiting:**
  - Giới hạn số lượt upload/ngày và số bình luận/phút theo từng `user_id` để chống spam từ tài khoản hợp lệ.
- **Kiểm duyệt & Bản quyền:**
  - Có trang quy định/chính sách gỡ bỏ nội dung (Takedown) rõ ràng cho slide giảng viên hoặc đề thi có yêu cầu gỡ.
  - Mọi tài liệu đều có nút **Report**; trang Admin hỗ trợ ẩn/xóa nhanh tài liệu vi phạm.
- **Backup:**
  - Thiết lập lịch chạy `pg_dump` định kỳ để sao lưu metadata trên Neon.

---

## 5. Lộ Trình Triển Khai Gợi Ý

- **Giai đoạn 1 — Khởi tạo & Auth:** Setup Next.js + TypeScript + Tailwind, kết nối Neon + Drizzle, tích hợp Better Auth (Google OAuth + lọc `@vnu.edu.vn`).
- **Giai đoạn 2 — Dữ liệu Môn học:** Thiết kế schema (`users`, `schools`, `courses`, `documents`, `comments`, `votes`, `reports`), bật `unaccent` + `pg_trgm`, seed danh sách trường thành viên & môn học VNU.
- **Giai đoạn 3 — Storage & Viewer:** Cấu hình R2 Private Bucket + CORS, làm luồng Upload qua Presigned URL và trình xem `PDF.js` / Markdown / Code.
- **Giai đoạn 4 — Cộng đồng & Kiểm duyệt:** Làm tìm kiếm, Upvote, Comment, Bookmark, nút Report và trang Admin.
- **Giai đoạn 5 — Hoàn thiện & Launch:** Gắn Sentry, Rate Limit, test bảo mật, seed 10–15 môn đại cương & cơ sở ngành hot nhất VNU và mở chạy thử nghiệm.
