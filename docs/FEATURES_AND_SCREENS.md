# Đặc Tả Chức Năng & Màn Hình Frontend (Theo Từng Stage)

Tài liệu này mô tả chi tiết **các chức năng** và **danh sách màn hình / dashboard ở Frontend** của dự án **VNUDocs**, bám sát phạm vi và ràng buộc pháp lý trong [DEVELOPMENT.md](../DEVELOPMENT.md).

---

## Stage 1: MVP — Kho tài liệu lõi, An toàn & Tuân thủ Pháp lý

*Mục tiêu: Hoàn thiện luồng cốt lõi Đăng nhập $\rightarrow$ Tìm/Xem/Tải $\rightarrow$ Đóng góp $\rightarrow$ Kiểm duyệt & Quyền dữ liệu cá nhân.*

### 1. Chức năng cốt lõi (Stage 1)
1. **Xác thực & Onboarding:**
   - Đăng nhập Google OAuth, kiểm tra `email_verified === true` và domain khớp chính xác với danh sách `ALLOWED_EMAIL_DOMAINS` (mặc định `vnu.edu.vn`).
   - Chọn Trường thành viên / Khoa / Khóa, đặt nickname ẩn danh.
   - Tick riêng **2 ô consent** (*Điều khoản sử dụng* & *Xử lý dữ liệu cá nhân*), lưu vào `consent_logs`.
   - Chặn các API nghiệp vụ nếu chưa đồng ý hoặc khi đổi phiên bản điều khoản (ngoại trừ đăng xuất, quyền dữ liệu, khiếu nại).
2. **Tra cứu & Tìm kiếm Môn học:**
   - Duyệt theo Trường thành viên $\rightarrow$ Môn học.
   - Tìm kiếm tiếng Việt không dấu (`unaccent` + `pg_trgm`), hỗ trợ tên viết tắt (`course_aliases`: `CTDL`, `GT1`, `MMT`...).
3. **Đóng góp tài liệu (Upload):**
   - Hỗ trợ **PDF, Markdown, Code**.
   - Gắn Trường, Mã môn, Loại tài liệu, Kỳ học, Giảng viên; bắt buộc đính kèm bằng chứng được phép (với Slide/Đề thi) và tick cam kết bản quyền theo từng file.
   - Upload trực tiếp lên `tmp/` R2 $\rightarrow$ Server copy sang key chính thức, kiểm tra magic bytes (PDF) / UTF-8 (Markdown/Code) $\rightarrow$ Trạng thái `pending`.
4. **Xem & Tải tài liệu:**
   - Xem trực tiếp trên web: `PDF.js` (PDF), Markdown (đã sanitize HTML), Code (`text/plain`, highlight cú pháp).
   - Tải xuống qua Presigned GET URL ngắn hạn (áp dụng Rate Limit lưu ở Postgres/Redis).
5. **Tương tác tối thiểu *(Tạm ẩn bình luận)*:**
   - Upvote / Downvote đánh giá chất lượng.
   - Bookmark lưu vào Tủ tài liệu cá nhân.
6. **Cài đặt tài khoản & Quyền dữ liệu cá nhân (Luật 91/2025/QH15):**
   - Xem/sửa thông tin, xem lịch sử `consent_logs`, rút lại đồng ý.
   - Xóa tài khoản (xóa thông tin cá nhân, session, liên kết Google; cho chọn *Xóa hẳn* hoặc *Ẩn danh hóa* tài liệu trừ tài liệu đang tranh chấp).
7. **Kiểm duyệt & Takedown:**
   - Duyệt bài trước khi hiển thị (`pending` $\rightarrow$ `published`).
   - Chế tài khóa tài khoản 3 mức (Cảnh cáo / Khóa tạm 7–30 ngày / Khóa vĩnh viễn) + xử lý khiếu nại.
   - Nút Report trong app + Biểu mẫu `/takedown` công khai (không cần đăng nhập).
   - 2 luồng Takedown: Luồng A (ẩn ngay đề bảo mật/mã độc) & Luồng B (tạm ẩn $\le$ 72h, phản đối 10 ngày làm việc, khôi phục $\le$ 72h).

### 2. Danh sách Màn hình / Dashboard (Stage 1 — `src/app/`)

#### A. Nhóm Cổng vào & Pháp lý (`(auth)/`, `(legal)/`)
| Route | Tên màn hình | Thành phần chính |
| :--- | :--- | :--- |
| `/login` | **Trang Đăng nhập** | Giới thiệu ngắn, nút Google OAuth (`@vnu.edu.vn`), footer 4 trang pháp lý. |
| `/onboarding` | **Thiết lập lần đầu / Xác nhận lại** | Chọn Trường/Khoa/Khóa, nickname, **2 ô checkbox consent** tách biệt. |
| `/terms`, `/privacy`, `/guidelines` | **Trang Pháp lý tĩnh** | Hiển thị nội dung 3 văn bản pháp lý chuẩn. |
| `/takedown` | **Trang Yêu cầu Gỡ bỏ (Công khai)** | Biểu mẫu gửi yêu cầu gỡ bỏ bản quyền/khẩn cấp **không cần đăng nhập**. |

#### B. Nhóm Không gian Sinh viên (`(main)/`)
| Route | Tên màn hình | Thành phần chính |
| :--- | :--- | :--- |
| `/` | **Trang chủ (Home Dashboard)** | Thanh tìm kiếm trung tâm (mã môn, không dấu, tên tắt), lọc theo Trường thành viên, môn học nổi bật & tài liệu mới duyệt. |
| `/courses/[code]` | **Trang Môn học** | Tab theo loại (*Đề thi*, *Slide PDF*, *Lab/Code*, *Ghi chú*), lọc theo kỳ học/giảng viên, sắp xếp theo Upvote/Mới nhất. |
| `/documents/[id]` | **Trang Xem Tài liệu** | Trình xem trực tiếp (`PDF.js` / Markdown / Code), metadata tài liệu, Upvote/Downvote, Bookmark, Tải xuống, nút Báo cáo (Report). |
| `/upload` | **Trang Đóng góp Tài liệu** | Kéo-thả file, chọn Trường & Mã môn (autocomplete), kỳ học/giảng viên, ô đính kèm bằng chứng được phép, checkbox cam kết bản quyền. |
| `/library` | **Tủ Tài liệu Cá nhân (User Dashboard)** | Tab *Đã lưu (Bookmarks)* và Tab *Đã đóng góp* (theo dõi trạng thái `pending` / `published` / `hidden`, nút xóa nếu không tranh chấp). |
| `/settings` | **Cài đặt & Quyền Dữ liệu** | Sửa nickname/trường, xem lịch sử consent, rút lại đồng ý, nút **Xóa tài khoản** (chọn xóa hẳn hoặc ẩn danh tài liệu). |

#### C. Nhóm Quản trị (`admin/` — Chỉ `role = 'admin'`)
| Route | Tên màn hình | Thành phần chính |
| :--- | :--- | :--- |
| `/admin` | **Admin Overview Dashboard** | Thống kê số bài `pending`, số report mới, hồ sơ Takedown đang mở và cảnh báo mốc thời hạn (24h / 72h). |
| `/admin/moderation` | **Hàng đợi Duyệt bài** | Xem trước file `pending` + bằng chứng cho phép $\rightarrow$ Bấm **Duyệt (`published`)** hoặc **Từ chối/Xóa** kèm lý do. |
| `/admin/takedown` | **Xử lý Report & Takedown** | Quản lý Luồng A (ẩn ngay) và Luồng B (đếm hạn 72h tạm ẩn, 10 ngày làm việc phản đối, 72h khôi phục; lưu chứng cứ 2 chiều). |
| `/admin/users` | **Quản lý Tài khoản** | Áp dụng khóa 3 mức (Cảnh cáo / Khóa tạm / Khóa vĩnh viễn) và xử lý khiếu nại mở khóa. |

---

## Stage 2: Hoàn thiện trải nghiệm & Cộng đồng

*Mục tiêu: Tăng mức độ gắn kết sau khi MVP ổn định và đã xác nhận xong các vấn đề pháp lý (NĐ 147/2024).*

### 1. Chức năng bổ sung
- **Hỏi đáp / Bình luận:** Thảo luận, góp ý sửa đáp án ngay dưới tài liệu.
- **Mở rộng định dạng & Tối ưu file:** Tự động chuyển **PPTX / DOCX $\rightarrow$ PDF** (cần worker riêng), tạo ảnh thumbnail trang đầu, nén file PDF scan nặng.
- **Thông báo (Notifications):** Báo qua email/web khi tài liệu được duyệt, bị tạm ẩn, hoặc môn theo dõi có tài liệu mới.
- **Cá nhân hóa:** Theo dõi môn học, lịch sử xem gần đây, bảng xếp hạng đóng góp (theo nickname).

### 2. Màn hình / Dashboard bổ sung ở Frontend
| Route / Vị trí | Thành phần |
| :--- | :--- |
| `/notifications` (hoặc Chuông trên Navbar) | Danh sách thông báo duyệt bài, Takedown, tài liệu mới từ môn theo dõi. |
| `/library` *(Mở rộng)* | Thêm mục **Lịch sử xem gần đây** và **Môn học tôi đang theo dõi**. |
| `/documents/[id]` *(Mở rộng)* | Khung **Bình luận / Hỏi đáp** bên dưới tài liệu. |
| `/leaderboard` *(Tùy chọn)* | Bảng vinh danh các nickname đóng góp nhiều tài liệu chất lượng. |
| `/admin/analytics` | Thống kê từ khóa/môn học được tìm nhiều nhưng đang thiếu tài liệu. |

---

## Stage 3: Hệ sinh thái mở rộng (Tầm nhìn dài hạn)

*Mục tiêu: Kết nối các dịch vụ trong hệ sinh thái (`docs`, `market`, `date`...) và mở rộng hạ tầng.*

1. **SSO (Đăng nhập 1 lần):** Dùng chung tài khoản và session trên các subdomain của hệ sinh thái.
2. **Tìm kiếm sâu & AI hỗ trợ:** Tìm kiếm nội dung bên trong file PDF (OCR), tóm tắt tài liệu dài.
3. **Nâng cấp hạ tầng:** Tách worker xử lý file nặng sang VPS riêng nếu vượt hạn mức miễn phí của Vercel/Neon.
