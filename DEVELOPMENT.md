# Tài Liệu Phát Triển Dự Án: VNUDocs

> **Định vị:** Kho tài liệu học tập mở cho mọi người, tổng hợp từ nhiều nguồn và do sinh viên **Đại học Quốc gia Hà Nội (VNU)** đóng góp. Chạy thử nghiệm với **UET** trước, **HUS** và **USSH** bổ sung sau; thiết kế dữ liệu vẫn cho phép thêm các trường khác (UEB, ULIS, UMP, VJU, IS...) sau.
> **Lưu ý pháp lý:** Đây là dự án độc lập do cá nhân sinh viên phát triển, phi thương mại, **không phải kênh chính thức của ĐHQGHN (VNU)**.
> **Trách nhiệm:** VNUDocs chỉ là bên đứng giữa. Người đăng tự chịu trách nhiệm và tự xử lý nếu tài liệu có vấn đề; VNUDocs tiếp nhận yêu cầu, ẩn hoặc gỡ tài liệu và chuyển hồ sơ. Xem [điều khoản](./docs/legal/terms.md).

---

## 1. Mục tiêu & Phạm vi MVP

### 1.1. Điểm khác biệt cốt lõi
- **Chuẩn hóa theo VNU:** Phân loại tài liệu theo **Trường thành viên / Khoa trực thuộc**, **Mã học phần** (VD: `UET.CS1058`, `UET.MAT1050`, `PHI1006`), **Giảng viên**, và **Kỳ học/Khóa**.
- **Tìm kiếm theo ngôn ngữ sinh viên:** Hỗ trợ tìm không dấu, gõ tắt tên môn quen thuộc (VD: `CTDL`, `MMT`, `HDH`, `Triết`, `GT1`) thông qua bảng `course_aliases`.
- **Mở để đọc, xác thực để đóng góp:** Bất kỳ ai cũng tìm, xem và tải được tài liệu `published` của mọi trường mà không cần đăng nhập; chỉ các tính năng cần tài khoản mới yêu cầu email VNU (xem mục 1.4). Cấu hình mặc định là `ALLOWED_EMAIL_DOMAINS="vnu.edu.vn,hus.edu.vn,sv.ussh.edu.vn,st.vju.ac.vn"`. Chỉ email đã xác minh thuộc danh sách mới được đăng nhập và dùng các tính năng cần tài khoản. Hỗ trợ hiển thị ẩn danh/nickname ở giao diện công khai.

### 1.2. Định dạng tài liệu hỗ trợ (MVP)
- **PDF** (tài liệu ôn tập, đề cương, đề thi được phép công bố) — xem trực tiếp bằng `PDF.js`.
- **Markdown** (ghi chú ôn tập, tóm tắt kiến thức tự soạn) — render có **sanitize HTML**.
- **Code** (tài liệu tham khảo, code mẫu tự viết không vi phạm liêm chính học thuật) — hiển thị syntax highlighting.
- **Ảnh JPG/PNG** (ghi chú viết tay, tài liệu chụp lại) — người dùng chọn nhiều ảnh, sắp thứ tự, trình duyệt ghép thành **một PDF** và loại bỏ metadata (gồm vị trí GPS) trước khi tải lên. Server và R2 chỉ nhận file PDF kết quả, không nhận ảnh gốc.
- *Không hỗ trợ PPTX trực tiếp ở MVP để tránh phát sinh dịch vụ convert riêng.*

### 1.3. Tính năng cốt lõi MVP
1. **Đăng nhập & Onboarding:** Google OAuth (kiểm tra danh sách domain VNU), chọn **Trường thành viên / Khoa / Khóa** lần đầu (12 trường của ĐHQGHN hoặc "Đơn vị khác thuộc VNU"). Trường chỉ dùng cho hồ sơ và bảng xếp hạng, không giới hạn tài liệu được xem.
2. **Trang Môn học:** Lọc tài liệu theo loại (*Đề thi được phép công bố*, *Bài tập/Lab*, *Ghi chú tự soạn*). Có nút **Yêu cầu tài liệu**: mỗi tài khoản yêu cầu một lần cho mỗi môn; admin xem môn nào đang thiếu.
3. **Upload tài liệu:** Kéo-thả file lên thẳng R2, gắn tag trường/mã môn, loại tài liệu, kỳ học, giảng viên, kèm checkbox cam kết bản quyền cho từng tài liệu. Giai đoạn đầu mặc định duyệt trước khi hiển thị (`pending` $\rightarrow$ `published`, hoặc `rejected` kèm lý do; người đăng được sửa và gửi lại trong 30 ngày).
4. **Trình xem tài liệu:** Xem PDF/Markdown/Code trực tiếp trên web + nút tải xuống, không cần đăng nhập. Cuối trang có **Tài liệu liên quan**: cùng môn trước, rồi môn tương tự ở trường khác (so tên môn sau khi bỏ dấu và chuyển chữ thường, chưa cần đổi schema).
5. **Tương tác, Cài đặt & Kiểm duyệt:** Upvote/Downvote, Bookmark, trang **Cài đặt tài khoản** (xem, sửa, xóa tài khoản, rút đồng ý), nút **Báo cáo (Report)** và trang **Admin duyệt/từ chối/ẩn/gỡ bài**.
   - *Không có tính năng **Bình luận / Hỏi đáp** công khai ở mọi giai đoạn để giảm rủi ro bị xếp loại là mạng xã hội (theo NĐ 147/2024/NĐ-CP). Cũng không có tính năng đánh giá giảng viên.*
6. **Điểm đóng góp & Bảng xếp hạng (`/leaderboard`):** Xem quy tắc ở mục 1.5.

### 1.4. Quyền truy cập
| Đối tượng | Được làm |
| :--- | :--- |
| **Khách (không đăng nhập)** | Tìm, xem, tải tài liệu `published` của mọi trường; xem bảng xếp hạng; gửi yêu cầu gỡ bỏ qua `/takedown`. |
| **Đã đăng nhập email VNU** | Thêm: tải tài liệu lên, vote, lưu tài liệu (Bookmark), gửi yêu cầu tài liệu, dùng nút Báo cáo (Report). |
| **Admin** | Thêm: duyệt, từ chối, ẩn, gỡ tài liệu; xử lý takedown; quản lý tài khoản, môn học và yêu cầu tài liệu. |

- Khách bấm **"Tải tài liệu lên"**: hiện hộp thoại mời đăng nhập để nhận điểm đóng góp, có nút **"Đăng nhập bằng email VNU"** và **"Để sau"**. Bấm "Để sau" thì đóng hộp thoại, không cho gửi file.

### 1.5. Điểm đóng góp & Bảng xếp hạng
- Trang chủ và `/leaderboard` ghi rõ bảng xếp hạng chính thức tính điểm từ ngày **1/1/2027** theo giờ Việt Nam. Các kỳ trước vẫn có thể xem lại.
- Tài liệu chuyển sang `published`: **+5**. Bộ nhiều ảnh ghép lại tính là 1 tài liệu.
- Mỗi upvote đang có hiệu lực: **+1**. Mỗi downvote đang có hiệu lực: **-1**. Không được tự vote tài liệu của mình.
- **Vote của tài khoản bị khóa vĩnh viễn không được tính**, cả trong điểm lẫn số vote hiển thị trên tài liệu. Vote của tài khoản khóa tạm hoặc bị cảnh cáo vẫn được tính. Vote không bị xóa, nên được tính lại nếu khiếu nại thành công và tài khoản được mở khóa.
- Tổng điểm của một người trong một kỳ thấp nhất là **0**.
- Tài liệu `hidden` tạm ngừng tính điểm; tài liệu `removed` hoặc bị người đăng xóa thì mất toàn bộ điểm của tài liệu đó.
- **Kỳ xếp hạng:** mỗi năm có 2 kỳ, theo giờ Việt Nam: **"Nửa đầu năm"** từ 01/01 đến hết 30/06 và **"Nửa cuối năm"** từ 01/07 đến hết 31/12. Kỳ xếp hạng khác với "Kỳ học" gắn trên tài liệu.
- **Mốc tính điểm:** +5 tính vào kỳ chứa ngày duyệt; +1/-1 tính vào kỳ chứa ngày vote, nếu đổi vote thì lấy ngày đổi.
- Bảng xếp hạng công khai, mặc định mở kỳ hiện tại, chọn xem được các kỳ trước. **Không lọc theo trường**, thứ hạng luôn tính trên toàn bảng. Các cột: **thứ hạng, nickname (kèm avatar có logo trường ở góc), trường, điểm**.
- **Chỉ hiện người đã chọn tham gia:** ô "Hiện tôi trên bảng xếp hạng" ở onboarding không bắt buộc và không tick sẵn; đổi được trong `/settings`. Tài khoản đang bị khóa không hiện trên bảng.

### 1.6. Avatar người dùng
- Không bắt buộc. Chưa có ảnh thì hiện ký tự lấy từ nickname trên nền pastel. **Không lấy ảnh từ tài khoản Google.**
- Nhận **JPG, PNG, WebP tối đa 2 MB**. Trình duyệt cắt vuông, thu về **256 x 256**, xóa metadata gồm vị trí GPS rồi mới tải lên. Server kiểm tra lại định dạng thật và dung lượng.
- Hiện ngay, không chờ duyệt. Người dùng đổi hoặc xóa trong `/settings`; admin gỡ được ở `/admin/users`.
- Xóa tài khoản thì xóa file avatar ngay lập tức.

---

## 2. Tech Stack Chính Thức

| Thành phần | Công nghệ / Dịch vụ | Ghi chú triển khai |
| :--- | :--- | :--- |
| **Web & API** | **Next.js (App Router)** + TypeScript + Tailwind CSS | Kiến trúc fullstack chuẩn. |
| **Xem tài liệu** | **PDF.js** + Markdown Renderer + Code Highlighter | Sanitize HTML khi render Markdown. |
| **Xác thực (Auth)** | **Better Auth** (Google OAuth) | Kiểm tra ở server: `email_verified === true` và domain nằm trong danh sách cấu hình. |
| **Database** | **PostgreSQL** (**Neon**) | Gói free 1GB, 100 CU-giờ/tháng; tránh ping DB liên tục. |
| **ORM** | **Drizzle ORM** | Dễ migrate/chuyển sang VPS sau này; schema tại `src/db/schema.ts`. |
| **Tìm kiếm** | **Postgres Full-Text Search** (`unaccent` + `pg_trgm`) | Tìm không dấu theo tiêu đề, tên môn, alias, tag và hỗ trợ mã môn. Cần hàm bọc `IMMUTABLE` cho `unaccent` để đánh index. |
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
   - Chọn **Trường thành viên / Khoa** thuộc ĐHQGHN: UET, HUS, USSH, ULIS, UEB, UEd, VJU, UMP, UL, HSB, IS, SIS hoặc "Đơn vị khác thuộc VNU" (chỉ dùng cho hồ sơ và bảng xếp hạng).
   - Hiển thị **2 ô checkbox tách biệt** (không tick sẵn): (1) Đồng ý *Điều khoản sử dụng* và (2) Đồng ý *Xử lý dữ liệu cá nhân* (theo Luật BVDLCN 91/2025/QH15 & NĐ 356/2025/NĐ-CP).
   - Hiển thị thêm ô thứ ba **"Hiện tôi trên bảng xếp hạng"**: không bắt buộc, không tick sẵn, tách khỏi 2 ô đồng ý ở trên.
   - Lưu bằng chứng vào bảng `consent_logs` (`user_id`, `document_id` nullable, `doc_type`, `version`, `action`, `created_at`). Tra `purpose` theo cặp `doc_type`, `version` trong `consent_versions`. **Không** cấu hình `ON DELETE CASCADE` từ `users` sang `consent_logs`.
   - **Chặn API khi chưa đồng ý:** Kiểm tra consent ở server cho mọi API của **tính năng cần tài khoản** (upload, vote, bookmark, yêu cầu tài liệu, Report); **không** chặn tìm kiếm, xem, tải tài liệu `published` và xem bảng xếp hạng, kể cả khi người dùng đã đăng nhập nhưng chưa đồng ý; hỏi lại khi đổi phiên bản điều khoản; tự dọn các tài khoản bỏ dở onboarding. **Ngoại trừ** các API bảo vệ quyền người dùng (đăng xuất, xem/sửa/rút đồng ý/xóa tài khoản, khiếu nại).

### 3.2. Luồng Upload File (Client $\rightarrow$ `tmp/` R2 $\rightarrow$ Key chính thức)
1. **Nếu người dùng chọn ảnh JPG/PNG:** Client cho sắp thứ tự, ghép thành **một file PDF** ngay trên trình duyệt và loại bỏ metadata của ảnh (gồm vị trí GPS). Từ bước 2, file này đi theo đúng luồng PDF, server vẫn kiểm tra như mọi PDF khác.
2. Client gửi metadata (tên file, dung lượng, MIME type, mã môn, cam kết bản quyền...) lên Next.js API (yêu cầu session hợp lệ và đã consent).
3. Server validate bằng **Zod** (định dạng `pdf`, `md`, `txt`, `py`, `java`, `cpp`, `c`, `js`, `ts`; dung lượng 1 byte – 25 MiB) và kiểm tra **Rate Limit** (10 lần khởi tạo/phút/tài khoản, lưu ở bảng `rate_limits` trong PostgreSQL).
4. Server tạo **Presigned Put URL** (hết hạn sau **300 giây**) trỏ vào thư mục tạm **`tmp/`** trên R2, **ký cả `Content-Type` và `Content-Length`** vào URL.
5. Client upload file trực tiếp lên `tmp/` trên R2 (không đi qua Vercel Function).
6. Upload xong (trong vòng **15 phút**), Client gọi API xác nhận (`POST /api/upload/{id}/confirm`):
   - Server kiểm tra quyền sở hữu object key, **copy file từ `tmp/` sang key chính thức** (nơi client không có quyền ghi để tránh bị ghi đè sau khi kiểm tra), rồi kiểm tra trên bản chép đó:
     - **Với PDF:** Kiểm tra dung lượng và **magic bytes** `%PDF-`.
     - **Với Markdown / Code:** Kiểm tra đuôi file hợp lệ, giải mã **UTF-8** được; khi trả về để xem/tải phải dùng `text/plain` hoặc ép tải xuống, không để trình duyệt chạy như HTML.
   - Lưu metadata với `status = 'pending'` (chờ duyệt) và ghi `consent_logs` gắn với `document_id` **trong cùng một giao dịch PostgreSQL**. Tự động dọn dẹp các file trong `tmp/` (lifecycle R2 1 ngày) và các bản upload bỏ dở quá 1 giờ (Vercel Cron `/api/maintenance`, 02:00 UTC hằng ngày).
7. **Khi tài liệu bị từ chối (`rejected`):** giữ file **30 ngày**. Trong thời gian đó người đăng được sửa và gửi lại (trạng thái về `pending`; nếu thay file thì đi lại luồng upload từ bước 1). Quá hạn thì hệ thống tự xóa file.

### 3.3. Luồng Xem & Tải File (Private Bucket)
1. Bất kỳ ai, kể cả khách không đăng nhập, yêu cầu xem/tải tài liệu (`status = 'published'`).
2. Server kiểm tra trạng thái tài liệu (`published` công khai; `pending` chỉ dành cho `admin`) và **Rate Limit lượt tải** (60 lượt/phút, lưu ở bảng `rate_limits` trong PostgreSQL): theo `user_id` nếu đã đăng nhập, theo **IP** nếu là khách trên Vercel. Bucket vẫn private; server tạo **Presigned Get URL** hết hạn sau **60 giây** từ R2. Mỗi tài khoản chỉ tính một lượt tải cho mỗi tài liệu (`document_downloads`); khách tính một lượt trong 30 ngày theo IP.
3. Trình duyệt dùng URL tạm thời này để tải/hiển thị PDF qua `PDF.js`.

---

## 4. Bảo mật, Pháp lý & Kiểm duyệt

- **Validation & Sanitization:**
  - Validate toàn bộ API input bằng **Zod**.
  - Tuyệt đối không render HTML thô trong Markdown nếu chưa qua thư viện sanitize (chống XSS).
- **Rate Limiting:**
  - Lưu bộ đếm trong bảng `rate_limits` ở **PostgreSQL** (khóa HMAC, không lưu trong bộ nhớ serverless), giới hạn **lượt khởi tạo upload** (10/phút/tài khoản) và **lượt cấp URL tải** (60/phút theo `user_id` nếu đã đăng nhập, theo **IP** nếu là khách trên Vercel).
- **Quy chuẩn nội dung nghiêm ngặt:**
  - Không nhận slide thuộc sở hữu của giảng viên hoặc tài liệu do AI tạo ra. Chỉ cho đăng đề thi khi giảng viên/đơn vị đào tạo cho phép chia sẻ công khai hoặc đã công bố công khai.
  - Cấm tuyệt đối đề thi HSA (kể cả chép lại theo trí nhớ), đề thi đang diễn ra, giáo trình scan nguyên cuốn và code lab vi phạm liêm chính học thuật.
- **Quy trình Takedown (Ẩn trước, xóa sau & Luồng khẩn cấp):**
  - Mọi tài liệu đều có nút **Report** (cần đăng nhập; khách được dẫn sang `/takedown`); công khai biểu mẫu trên `/takedown` **không cần đăng nhập** (cho giảng viên/tổ chức ngoài); bảng `takedown_requests` lưu đầy đủ: hồ sơ bên yêu cầu (kể cả SĐT, số giấy tờ tùy thân, chứng cứ), giờ nhận, giờ ẩn, hồ sơ phản đối, kết quả. Trong thời gian tranh chấp, người đăng **không thể tự xóa** tài liệu gốc để bảo toàn chứng cứ.
  - **Luồng khẩn cấp (phi bản quyền):** Đề thi bảo mật (HSA...), mã độc, lộ dữ liệu cá nhân $\rightarrow$ ẩn/gỡ ngay lập tức, không áp dụng vòng phản đối.
  - **Luồng bản quyền (Điều 114 NĐ 17/2023/NĐ-CP, sửa đổi bởi NĐ 134/2026/NĐ-CP):** Cơ quan thẩm quyền yêu cầu thì xử lý trong **24 giờ**; chủ thể quyền yêu cầu thì tạm ẩn chậm nhất **72 giờ**, gửi thông báo cho **cả hai bên** (kèm chứng cứ của bên yêu cầu cho người đăng); tiếp nhận phản đối trong **10 ngày làm việc**; **khôi phục trong 72 giờ** khi phản đối có chứng cứ và chuyển hồ sơ phản đối cho bên yêu cầu; sau khôi phục giữ nguyên trừ khi có quyết định thụ lý của Tòa án/cơ quan thẩm quyền.
- **Dữ liệu cá nhân (Luật 91/2025/QH15 & NĐ 356/2025/NĐ-CP):**
  - Giới hạn độ tuổi từ **đủ 16 tuổi trở lên**. Lưu IP/access log tối đa **90 ngày**, áp dụng cả với IP, access log và lượt tải của khách (chỉ dùng để chống lạm dụng). Cam kết báo cáo sự cố lộ dữ liệu cá nhân trong **72 giờ**.
  - Công khai trang `/privacy` nêu rõ danh tính người vận hành, nhóm dữ liệu thành viên, nhóm dữ liệu hồ sơ Takedown và nhóm dữ liệu khách truy cập, bên nhận dữ liệu & máy chủ ở nước ngoài (Vercel, Neon, R2, **Google**, **Sentry** — kiểm tra thực tế đã tắt PII/IP), đầy đủ quyền (gồm quyền cung cấp dữ liệu, khiếu nại A05/khởi kiện/đòi bồi thường) và thời hạn: **phản hồi 2 ngày làm việc, xem/sửa/cung cấp 10 ngày, rút đồng ý/hạn chế/phản đối 15 ngày, xóa 20 ngày (30 ngày nếu qua bên thứ ba); chỉ gia hạn tối đa 1 lần**.
  - Trang **Cài đặt tài khoản** cho phép xóa tài khoản (xóa thông tin cá nhân, session, liên kết Google; cho chọn xóa hoặc ẩn danh tài liệu trừ trường hợp đang tranh chấp; chỉ giữ bằng chứng consent và takedown tối thiểu có thời hạn).

---

## 5. Lộ Trình Triển Khai

- **Giai đoạn 1 — Pháp lý, Khởi tạo & Auth:**
  - Hỏi luật sư xác nhận rủi ro giấy phép mạng xã hội (NĐ 147/2024/NĐ-CP) và nghĩa vụ **hồ sơ đánh giá tác động / chuyển dữ liệu xuyên biên giới** (Luật 91/2025/QH15, hạn nộp 60 ngày từ ngày đầu xử lý dữ liệu).
  - Hỏi luật sư về việc **cho mọi người xem và tải tài liệu công khai**: rủi ro bản quyền, phạm vi giấy phép người đăng cấp, và căn cứ pháp lý để xử lý dữ liệu của khách (IP, access log, lượt tải).
  - Setup Next.js + TypeScript + Tailwind, kết nối Neon + Drizzle, tích hợp Better Auth (Google OAuth + danh sách domain VNU) và luồng Onboarding + `consent_logs`.
- **Giai đoạn 2 — Database Schema & Dữ liệu Môn học:**
  - Thiết kế đầy đủ **35 bảng** (chi tiết tại [docs/ERD.md](docs/ERD.md) và `src/db/schema.ts`): `document_formats`, `file_extensions`, `consent_versions`, `course_semesters`, `takedown_evidence`, `avatar_uploads`, `users` (có `role`, `show_on_leaderboard` mặc định tắt, `avatar_url`/`avatar_key` nullable, `lock`), `user_sanctions` (lịch sử cảnh cáo/khóa 3 mức và khiếu nại), `accounts`, `sessions`, `verifications`, `consent_logs` (có `document_id`, `SET NULL` khi xóa `users`/`documents`), `schools`, `course_definitions`, `courses`, `course_aliases`, `categories`, `tags`, `documents` (`uploading`/`pending`/`published`/`rejected`/`hidden`/`removed`, kèm `file_hash`, `download_count`, lý do từ chối, thời điểm duyệt/từ chối/ẩn/gỡ), `document_tags`, `votes` (kèm thời điểm vote, cập nhật lại khi đổi vote), `bookmarks`, `reports`, `document_requests` (duy nhất theo cặp `user_id` + môn học), `takedown_requests`, `retained_locks`, `document_downloads`, `rate_limits`, cùng các bảng góp ý, thông báo, an ninh và lượt truy cập.
  - **Điểm đóng góp tính từ `documents` và `votes`** khi truy vấn, không lưu một con số tổng riêng có thể bị lệch.
  - Bật `unaccent` (kèm hàm bọc `IMMUTABLE`) + `pg_trgm`, seed môn học của **UET** trước, **HUS** và **USSH** bổ sung sau (thêm trường chỉ cần bổ sung dữ liệu, không đổi schema). Bộ lọc chỉ hiện trường đã có môn học.
- **Giai đoạn 3 — Storage & Viewer:**
  - Cấu hình R2 Private Bucket + CORS, làm luồng Upload chặt chẽ qua Presigned URL (ký `Content-Type`/`Content-Length`, check magic bytes, dọn file dở), ghép ảnh JPG/PNG thành PDF ở client và trình xem `PDF.js` / Markdown / Code.
- **Giai đoạn 4 — Khai thác, Cài đặt & Kiểm duyệt:**
  - Làm tìm kiếm, Upvote/Downvote, Bookmark, Tài liệu liên quan, Yêu cầu tài liệu, điểm đóng góp & `/leaderboard`, trang **Cài đặt tài khoản** (xem/sửa/xóa/rút đồng ý), nút Report, trang Admin duyệt bài (`pending` $\rightarrow$ `published` / `rejected`) & xử lý Takedown, cùng 4 trang pháp lý (`/terms`, `/privacy`, `/takedown`, `/guidelines`).
- **Giai đoạn 5 — Hoàn thiện & Launch:**
  - Gắn Sentry (tắt PII), Rate Limit (bảng `rate_limits` trong PostgreSQL — đã có cho upload/download), thiết lập backup `pg_dump` (GitHub Actions, mã hóa, test khôi phục) + sao lưu R2, seed 10–15 môn hot nhất của UET bằng tài liệu hợp lệ và mở chạy thử nghiệm.

Xem trạng thái triển khai backend hiện tại tại [docs/BACKEND.md](docs/BACKEND.md) và hợp đồng API tại [docs/API_CONTRACT.md](docs/API_CONTRACT.md).
