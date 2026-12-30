# Đặc Tả Chức Năng & Màn Hình Frontend (Theo Từng Stage)

Tài liệu này mô tả chi tiết **các chức năng** và **danh sách màn hình / dashboard ở Frontend** của dự án **VNUDocs**, bám sát phạm vi và ràng buộc pháp lý trong [DEVELOPMENT.md](../DEVELOPMENT.md).

---

## Stage 1: MVP — Kho tài liệu lõi, An toàn & Tuân thủ Pháp lý

*Mục tiêu: Hoàn thiện luồng cốt lõi Tìm/Xem/Tải công khai $\rightarrow$ Đăng nhập $\rightarrow$ Đóng góp $\rightarrow$ Kiểm duyệt & Quyền dữ liệu cá nhân. Chạy thử nghiệm với **UET** trước (môn học, bộ lọc và tài liệu mẫu), **HUS** và **USSH** bổ sung sau. Stage 1 chỉ có giao diện sáng.*

### 1. Chức năng cốt lõi (Stage 1)
1. **Xác thực & Onboarding:**
   - Khách không đăng nhập vẫn tìm, xem, tải được tài liệu `published` của mọi trường và xem bảng xếp hạng. Cần đăng nhập để tải tài liệu lên, vote, lưu tài liệu, gửi yêu cầu tài liệu và dùng nút Báo cáo.
   - Đăng nhập Google OAuth, kiểm tra `email_verified === true` và domain khớp chính xác với danh sách `ALLOWED_EMAIL_DOMAINS` (mặc định `vnu.edu.vn`).
   - Chọn Trường (13 lựa chọn: UET, HUS, USSH, ULIS, UEB, UEd, VJU, UMP, UL, HSB, IS, SIS hoặc "Đơn vị khác thuộc VNU" đứng cuối; mỗi lựa chọn có logo, nhãn ngắn và tên đầy đủ; file logo gốc không được sửa) / Khoa / Khóa, đặt nickname ẩn danh. Trường chỉ dùng cho hồ sơ và bảng xếp hạng, không giới hạn tài liệu được xem.
   - Tick riêng **2 ô consent** (*Điều khoản sử dụng* & *Xử lý dữ liệu cá nhân*), lưu vào `consent_logs`.
   - Ô thứ ba **"Hiện tôi trên bảng xếp hạng"**: không bắt buộc, không tick sẵn, tách khỏi 2 ô consent; đổi được trong `/settings`.
   - Chặn API của các tính năng cần tài khoản nếu chưa đồng ý hoặc khi đổi phiên bản điều khoản (ngoại trừ đăng xuất, quyền dữ liệu, khiếu nại). Tìm, xem, tải công khai không bị chặn.
2. **Tra cứu & Tìm kiếm Môn học:**
   - Duyệt theo Trường thành viên $\rightarrow$ Môn học. Bộ lọc chỉ hiện trường đã có môn học, trước mắt là UET.
   - Trang danh sách môn chỉ lọc theo trường. Năm thường học (dữ liệu lưu học kỳ: HK1, HK2 là Năm 1; HK3, HK4 là Năm 2) ghi ở trang môn; đây là lúc môn thường được xếp học, khác với \"Kỳ học\" gắn trên tài liệu và khác với kỳ xếp hạng.
   - Tìm kiếm tiếng Việt không dấu (`unaccent` + `pg_trgm`), hỗ trợ tên viết tắt (`course_aliases`: `CTDL`, `GT1`, `MMT`...).
   - Kết quả tài liệu xếp theo độ khớp: khớp ở tên tài liệu, rồi môn học; bằng nhau thì xét upvote, rồi ngày duyệt.
   - **Yêu cầu tài liệu:** mỗi tài khoản yêu cầu một lần cho mỗi môn; admin xem môn nào đang thiếu.
3. **Đóng góp tài liệu (Upload):**
   - Hỗ trợ **PDF, Markdown, Code** và **ảnh JPG/PNG**: chọn nhiều ảnh, sắp thứ tự, ghép thành một PDF ngay trên trình duyệt và loại bỏ metadata (gồm vị trí GPS).
   - Khách bấm "Tải tài liệu lên" sẽ thấy hộp thoại mời đăng nhập để nhận điểm đóng góp; bấm "Để sau" thì đóng hộp thoại, không cho gửi file.
   - Gắn Trường, Mã môn, Loại tài liệu, Kỳ học và tick cam kết bản quyền theo từng file, trong đó người đăng nhận tự chịu trách nhiệm và tự xử lý khi có khiếu nại.
   - Upload trực tiếp lên `tmp/` R2 $\rightarrow$ Server copy sang key chính thức, kiểm tra magic bytes (PDF) / UTF-8 (Markdown/Code) $\rightarrow$ Trạng thái `pending`.
   - Tài liệu `rejected` được giữ file 30 ngày; trong thời gian đó người đăng được sửa và gửi lại (về `pending`), quá hạn thì file tự xóa.
4. **Xem & Tải tài liệu:**
   - Xem trực tiếp trên web: `PDF.js` (PDF), Markdown (đã sanitize HTML), Code (`text/plain`, highlight cú pháp).
   - Tải xuống qua Presigned GET URL ngắn hạn (áp dụng Rate Limit lưu ở Postgres/Redis: theo `user_id` nếu đã đăng nhập, theo IP nếu là khách).
   - **Tài liệu liên quan** ở cuối trang xem: cùng môn trước, rồi môn tương tự ở trường khác (so tên môn sau khi bỏ dấu và chuyển chữ thường).
5. **Tương tác tối thiểu *(Không có bình luận công khai, không có đánh giá giảng viên)*:**
   - Upvote / Downvote đánh giá chất lượng tài liệu, không được tự vote tài liệu của mình.
   - Bookmark lưu vào Tủ tài liệu cá nhân.
   - **Điểm đóng góp:** tài liệu chuyển sang `published` được +5 (bộ nhiều ảnh ghép lại tính là 1 tài liệu); mỗi upvote đang có hiệu lực +1; mỗi downvote đang có hiệu lực -1; vote của tài khoản bị khóa vĩnh viễn không được tính, cả trong điểm lẫn số vote hiển thị (khóa tạm và cảnh cáo vẫn tính); tổng điểm trong một kỳ thấp nhất là 0. Tài liệu `hidden` tạm ngừng tính điểm; tài liệu `removed` hoặc bị người đăng xóa thì mất toàn bộ điểm của nó.
   - **Bảng xếp hạng:** mỗi năm có 2 kỳ theo giờ Việt Nam, "Nửa đầu năm" (01/01 đến hết 30/06) và "Nửa cuối năm" (01/07 đến hết 31/12); mặc định mở kỳ hiện tại, chọn xem được các kỳ trước; không lọc theo trường, thứ hạng luôn tính trên toàn bảng. +5 tính vào kỳ chứa ngày duyệt; +1/-1 tính vào kỳ chứa ngày vote, đổi vote thì lấy ngày đổi.
   - Thưởng mỗi kỳ (hai quý), tính theo thứ hạng lúc hết kỳ: hạng nhất 100.000đ, hạng nhì 50.000đ, hạng ba 10.000đ.
   - Bảng hiện tối đa 100 người đầu, chỉ gồm người đã chọn "Hiện tôi trên bảng xếp hạng" và có điểm trong kỳ; tài khoản đang bị khóa không hiện. Bằng điểm thì ai đạt số điểm đó trước đứng trên.
   - Người đang xem ở ngoài 100 người đầu thì thấy dòng của mình ở cuối bảng kèm hạng thật; chưa có điểm thì hạng ghi "??".
   - **Avatar:** không bắt buộc, không lấy ảnh Google. Nhận JPG, PNG, WebP tối đa 2 MB; trình duyệt cắt vuông, thu về 256 x 256, xóa metadata gồm vị trí GPS rồi mới tải lên; server kiểm tra lại định dạng và dung lượng. Hiện ngay, không chờ duyệt; admin gỡ được. Chưa có ảnh thì hiện ký tự lấy từ nickname.
6. **Cài đặt tài khoản & Quyền dữ liệu cá nhân (Luật 91/2025/QH15):**
   - Xem/sửa thông tin, xem lịch sử `consent_logs`, rút lại đồng ý.
   - Xóa tài khoản (xóa thông tin cá nhân, session, liên kết Google; cho chọn *Xóa hẳn* hoặc *Ẩn danh hóa* tài liệu trừ tài liệu đang tranh chấp).
7. **Kiểm duyệt & Takedown:**
   - Duyệt bài trước khi hiển thị (`pending` $\rightarrow$ `published`, hoặc `rejected` kèm lý do).
   - Chế tài khóa tài khoản 3 mức (Cảnh cáo / Khóa tạm 7–30 ngày / Khóa vĩnh viễn) + xử lý khiếu nại.
   - Nút Report trong app (cần đăng nhập) + Biểu mẫu `/takedown` công khai (không cần đăng nhập).
   - 2 luồng Takedown: Luồng A (ẩn ngay đề bảo mật/mã độc) & Luồng B (tạm ẩn $\le$ 72h, phản đối 10 ngày làm việc, khôi phục $\le$ 72h).

### 2. Danh sách Màn hình / Dashboard (Stage 1 — `src/app/`)

Quyền truy cập gồm 3 mức: **Công khai** (không cần đăng nhập), **Đăng nhập** (tài khoản email VNU) và **Admin** (`role = 'admin'`).

#### A. Nhóm Cổng vào & Pháp lý (`(auth)/`, `(legal)/`)
| Route | Tên màn hình | Quyền truy cập | Thành phần chính |
| :--- | :--- | :--- | :--- |
| `/login` | **Trang Đăng nhập** | Công khai | Giới thiệu ngắn, nút "Tiếp tục với Google" (`@vnu.edu.vn`), footer 4 trang pháp lý. `?next=` giữ trang trước đó, chỉ nhận đường dẫn nội bộ. `?error=domain` hiện thẻ "Email này không dùng được". Đã đăng nhập thì chuyển đi luôn. |
| `/onboarding` | **Thiết lập lần đầu / Xác nhận lại** | Đăng nhập | Chọn Trường (13 lựa chọn, "Đơn vị khác thuộc VNU" đứng cuối)/Khoa/Khóa, nickname, **2 ô checkbox consent** tách biệt, ô tùy chọn "Hiện tôi trên bảng xếp hạng" (không tick sẵn), "Thẻ thư viện" xem trước theo những gì đang nhập, nút đăng xuất. Khoa và Khóa là ô nhập chữ. Nickname 3 đến 24 ký tự gồm chữ, số, dấu chấm, gạch dưới; cảnh báo khi giống mã sinh viên. `?reason=terms`: chỉ hiện 2 ô consent để xác nhận lại. |
| `/account-locked` | **Tài khoản bị khóa** | Đăng nhập | Mức khóa, lý do, ngày mở khóa (nếu khóa tạm), hướng dẫn gửi khiếu nại qua email (trong 15 ngày, trả lời trong 5 ngày làm việc); vẫn cho đăng xuất và thực hiện quyền dữ liệu cá nhân ở `/settings`. Người không bị khóa được đưa về trang chủ. |
| `/terms`, `/privacy`, `/guidelines`, `/takedown-policy` | **Trang Pháp lý tĩnh** | Công khai | Nội dung 4 văn bản đọc từ `docs/legal/*.md` lúc build. Mục lục, neo từng mục, thẻ chuyển giữa 4 văn bản, khối tóm tắt ghi rõ văn bản đầy đủ mới có hiệu lực, chỗ chưa điền được tô nổi, in được. |
| `/takedown` | **Trang Yêu cầu Gỡ bỏ (Công khai)** | Công khai | Biểu mẫu gửi yêu cầu gỡ bỏ **không cần đăng nhập**. Chọn *Bản quyền* (luồng B, đủ hồ sơ) hoặc *Khẩn cấp* (luồng A, chỉ cần đường dẫn và mô tả), không chọn sẵn; chọn tư cách chủ sở hữu, người được ủy quyền hoặc cơ quan nhà nước. `?document=<id>` điền sẵn đường dẫn. Chứng cứ PDF, JPG, PNG. Gửi xong hiện mã hồ sơ. Khi chưa có API, bản production thay biểu mẫu bằng hướng dẫn gửi email. |

#### B. Nhóm Kho tài liệu & Không gian Sinh viên (`(main)/`)
| Route | Tên màn hình | Quyền truy cập | Thành phần chính |
| :--- | :--- | :--- | :--- |
| `/` | **Trang chủ (Home Dashboard)** | Công khai | Thanh tìm kiếm trung tâm (mã môn, không dấu, tên tắt), 4 thẻ loại tài liệu dẫn sang `/search`, kệ sách môn học, 3 tài liệu mới duyệt (kèm liên kết sang `/new-documents`), 5 người đầu bảng xếp hạng và cách tính điểm, nút **Tải tài liệu lên**. |
| `/search` | **Kết quả Tìm kiếm** | Công khai | Môn học khớp hiện trước (tối đa 5, có liên kết xem hết), rồi tài liệu, mỗi lần 20. Bộ lọc loại tài liệu (gồm cả *Ghi chú*) và kỳ học, mỗi nhóm chọn một, kèm số tài liệu; bộ lọc trường chỉ hiện khi có từ 2 trường. Sắp xếp *Khớp nhất* / *Nhiều upvote nhất* / *Mới nhất*. Không có từ khóa thì hiện tất cả tài liệu. |
| `/new-documents` | **Tài liệu mới** | Công khai | Tài liệu `published` xếp theo tháng duyệt (giờ Việt Nam), mới nhất trước. Lọc theo loại bằng `?type=`. Chỉ hiện 3 tháng gần đây có tài liệu, mỗi tháng tối đa 4 môn, mỗi môn một tài liệu mới nhất. Mục "Tài liệu mới" trên navbar trỏ tới đây. |
| `/courses` | **Danh sách Môn học** | Công khai | Duyệt môn theo Trường thành viên (chỉ hiện trường đã có môn học), tìm nhanh theo mã môn/tên tắt. Hai nhóm *Đã có tài liệu* và *Chưa có tài liệu*, mỗi nhóm hiện 6 môn đầu và nút xem tất cả. |
| `/courses/[slug]` | **Trang Môn học** | Công khai | Tab theo loại (*Tất cả*, *Đề thi*, *Slide PDF*, *Lab/Code*; ghi chú nằm trong *Tất cả*), lọc theo kỳ học, sắp xếp theo Upvote/Mới nhất, nút **Yêu cầu tài liệu** (cần đăng nhập, một lần cho mỗi môn). |
| `/documents/[id]` | **Trang Xem Tài liệu** | Công khai | Trình xem trực tiếp (`PDF.js` / Markdown / Code; trước khi có API thì dùng ba tệp ghi rõ "Tài liệu mẫu"): chuyển trang bằng nút, phím mũi tên, nhập số trang hoặc vuốt; thu phóng 50% đến 200%, chụm hai ngón và chạm đúp; toàn màn hình. Có trạng thái đang tải, mất mạng, tệp hỏng, có mật khẩu, không xem được. Tệp tải xuống mang tên tài liệu. Metadata tài liệu, người đăng, Tải xuống, **Cùng môn này** ở cuối trang (tối đa 4). Không vote được tài liệu của mình. Tài liệu không `published` trả 404. Upvote/Downvote, Bookmark và nút Báo cáo (Report) cần đăng nhập; khách muốn báo vi phạm được dẫn sang `/takedown`. |
| `/leaderboard` | **Bảng xếp hạng Đóng góp** | Công khai | Bộ chọn kỳ (*Nửa đầu năm* / *Nửa cuối năm* của từng năm, mặc định kỳ hiện tại). Bục cho 5 người đầu trên máy tính, 3 người trên điện thoại, sau đó là danh sách: thứ hạng, nickname (kèm avatar có logo trường ở góc), trường, điểm; tối đa 100 người, mở trang thấy 20 người và nút xem đủ. Dòng của người đang xem nằm ở cuối khi họ ở ngoài phần đang hiện. Thẻ cách tính điểm. Người đang đăng nhập được đánh dấu "Bạn"; chưa chọn hiện tên thì có liên kết tới `/settings`. Riêng quản trị viên có nút **Tài liệu** ở từng người, mở danh sách tài liệu người đó đã gửi kèm trạng thái, upvote, downvote, lượt tải và lượt lưu. |
| `/upload` | **Trang Đóng góp Tài liệu** | Đăng nhập | Ba phần *Chọn tệp*, *Mô tả*, *Quyền chia sẻ*. Kéo-thả hoặc chọn file; mỗi file tối đa 25 MB, tính cả PDF sau khi ghép ảnh. Chọn tối đa 40 ảnh JPG/PNG, sắp thứ tự rồi ghép thành một PDF. Tên tài liệu, loại, môn học (autocomplete theo tên, mã, tên tắt), kỳ học không bắt buộc. Hai checkbox cam kết quyền chia sẻ, không tick sẵn; chưa tick đủ thì nút gửi mờ, bấm vào hiện lời nhắc và không gửi. `?course=<slug>` điền sẵn môn. `?edit=<id>` sửa và gửi lại tài liệu bị từ chối của chính mình. Gửi xong hiện "Đã gửi, chờ duyệt". |
| `/library` | **Tủ Tài liệu Cá nhân (User Dashboard)** | Đăng nhập | Tab *Đã góp* và Tab *Đã lưu* kèm số lượng, tab nằm trên URL (theo dõi trạng thái `pending` / `published` / `rejected` kèm lý do / `hidden` / `removed`, điểm đóng góp, nút xóa nếu không tranh chấp; đang tranh chấp thì có nút *Xem hồ sơ*). Thẻ thư viện kèm điểm và hạng kỳ này. Bỏ lưu có *Hoàn tác*. Tài khoản bị khóa vẫn mở được. Với tài liệu `rejected`: hiện số ngày còn lại trước khi file bị xóa (30 ngày) và nút **Sửa và gửi lại**. |
| `/library/disputes/[id]` | **Hồ sơ Tranh chấp** | Đăng nhập (chỉ người đăng) | Lý do tạm ẩn, chứng cứ của bên yêu cầu, tiến trình, hạn phản đối 10 ngày làm việc, biểu mẫu gửi phản đối kèm chứng cứ (chỉ mở ở luồng B, đang tạm ẩn và còn hạn), kết quả xử lý. Giao diện riêng cho luồng A, chờ xử lý, đã phản đối, quá hạn, đã khôi phục, đã gỡ hẳn. Hồ sơ của cơ quan nhà nước không có phản đối; phản đối bị bác thì thấy lý do. Người khác nhận 404; tài khoản bị khóa vẫn mở và phản đối được. |
| `/settings` | **Cài đặt & Quyền Dữ liệu** | Đăng nhập | Đổi/xóa avatar, sửa nickname (7 ngày một lần)/trường, bật/tắt **"Hiện tôi trên bảng xếp hạng"** (mặc định tắt), xem lịch sử consent, **Tải dữ liệu của tôi** (tệp JSON), nút **Xóa tài khoản** (chọn xóa hẳn hoặc ẩn danh tài liệu, không chọn sẵn, phải gõ đúng nickname). Tài khoản bị khóa: không sửa hồ sơ, vẫn xem lịch sử, tải dữ liệu, ẩn tên khỏi bảng xếp hạng và xóa tài khoản. |

#### C. Nhóm Quản trị (`admin/` — Chỉ `role = 'admin'`)

Các trang dùng chung thanh mục có số việc đang chờ (cột trái trên máy tính, một nút mở ra trên điện thoại), đều đặt `noindex`. Người không phải admin nhận trang 404. Khi chưa nối API quản trị, bản production trả 404 ở server cho cả nhóm (`src/lib/admin-area.ts`).

| Route | Tên màn hình | Quyền truy cập | Thành phần chính |
| :--- | :--- | :--- | :--- |
| `/admin` | **Admin Overview Dashboard** | Admin | Bốn ô bấm được: số bài `pending`, số report mới, hồ sơ Takedown đang mở, thư góp ý mới. Số người truy cập hôm nay và biểu đồ 30 ngày. Danh sách việc xếp theo độ gấp, quá hạn đứng đầu và có chữ "Quá hạn" (mốc 24h / 72h). |
| `/admin/moderation` | **Hàng đợi Duyệt bài** | Admin | Bài gửi trước đứng trước, bài đang chọn nằm trên URL (`?document=`). Xem trước file `pending` + danh sách kiểm tra $\rightarrow$ Bấm **Duyệt (`published`)** hoặc **Từ chối (`rejected`)** kèm lý do, rồi tự sang bài kế. |
| `/admin/takedown` | **Xử lý Report & Takedown** | Admin | Quản lý Luồng A (ẩn ngay) và Luồng B (đếm hạn 72h tạm ẩn, 10 ngày làm việc phản đối, 72h khôi phục; lưu chứng cứ 2 chiều). Nút chỉ hiện khi trạng thái cho phép; *Gỡ hẳn* ở luồng B bị khóa tới khi hết hạn phản đối; đã có phản đối thì phải ghi vì sao phản đối không hợp lệ. Hồ sơ của cơ quan nhà nước: hạn 24 giờ, gỡ hẳn ngay sau khi kiểm tra. Số giấy tờ che sẵn. Tab báo cáo: xem lý do, đánh dấu đã xử lý, bỏ qua hoặc chuyển thành hồ sơ khẩn cấp. |
| `/admin/users` | **Quản lý Tài khoản** | Admin | Xếp quản trị viên trước, sinh viên sau. Tìm theo nickname, lọc theo quyền và theo mức xử lý. Áp dụng khóa 3 mức (Cảnh cáo / Khóa tạm / Khóa vĩnh viễn) và xử lý khiếu nại mở khóa; nút **Gỡ avatar** vi phạm. Nút **Tài liệu** mở danh sách tài liệu người đó đã gửi kèm số liệu. Không xử lý được chính mình và admin khác. |
| `/admin/courses` | **Quản lý Môn học** | Admin | Tìm môn, hiện 12 môn đầu và nút xem tất cả. Thêm/sửa môn học: mã, tên, tên viết tắt (`course_aliases`), tín chỉ, trường. Chặn mã trùng trong cùng trường; đổi mã không đổi đường dẫn trang môn. |
| `/admin/requests` | **Yêu cầu Tài liệu** | Admin | Danh sách môn đang thiếu, xếp theo số tài khoản yêu cầu (`document_requests`), lọc theo trường. |
| `/admin/announcements` | **Thông báo** | Admin | Viết, sửa, xóa, lưu nháp, ghim, hẹn giờ đăng và hẹn giờ gỡ. Kèm tối đa 8 ảnh hoặc một video, hoặc chỉ có chữ; có xem trước. |
| `/admin/feedback` | **Thư góp ý** | Admin | Thư người dùng gửi từ nút *Góp ý cho web* ở chân trang (phải đăng nhập, kèm tối đa 3 ảnh). Lọc theo trạng thái và loại, ghi chú nội bộ, đánh dấu đang xem hoặc đã xong, xóa hẳn. |
| `/admin/security` | **An ninh** | Admin | Việc nên xem trước, yêu cầu bị chặn theo ngày, lý do và giờ, đăng nhập và phiên đang mở, tài khoản tải nhiều bất thường, hoạt động trên web, nhật ký thao tác của quản trị viên, cấu hình an toàn, dung lượng. Xem 7, 30 hoặc 90 ngày. |

#### D. Cửa sổ nổi (Dialog / Drawer)
| Cửa sổ | Mở từ | Quyền truy cập | Thành phần chính |
| :--- | :--- | :--- | :--- |
| **Tìm nhanh (`Ctrl+K`)** | Mọi trang | Công khai | Ô tìm môn học/tài liệu, gợi ý theo mã môn và tên tắt, Enter để sang `/search`. |
| **Bảng thông báo** | Chuông trên navbar, mọi trang | Công khai; mục "Của bạn" cần đăng nhập | Hai mục: thông báo từ VNUDocs và thông báo của tài khoản (duyệt bài, số người upvote từng bài, vào hoặc rời top 5, cảnh báo). |
| **Mời đăng nhập** | Nút "Tải tài liệu lên", yêu cầu tài liệu, vote, lưu, báo cáo | Công khai (chỉ hiện với khách) | Tiêu đề và lý do riêng cho từng nút (với upload: nhận điểm đóng góp), nút **"Đăng nhập bằng email VNU"** và **"Để sau"** (đóng hộp thoại, không cho gửi file). |
| **Báo cáo (Report)** | `/documents/[id]` | Đăng nhập | Chọn 1 trong 6 lý do (không chọn sẵn), mô tả tối đa 500 ký tự (bắt buộc với *Lý do khác*), nút gửi. Mỗi tài khoản báo một lần cho mỗi tài liệu, xong thì nút thành "Đã báo cáo". Khách được chọn đăng nhập hoặc sang `/takedown`. |
| **Bộ lọc trên mobile** | `/search`, `/courses/[slug]` | Công khai | Ngăn kéo chứa các bộ lọc, nút Áp dụng và Xóa lọc. |
| **Xác nhận xóa tài liệu** | `/library` | Đăng nhập | Cảnh báo mất toàn bộ điểm của tài liệu; không cho xóa khi đang tranh chấp. |
| **Cắt ảnh đại diện** | `/settings` | Đăng nhập | Chọn ảnh JPG, PNG, WebP tối đa 2 MB, kéo và phóng to để chọn vùng vuông, xem trước dạng tròn, nút Lưu và Hủy; báo lỗi khi sai định dạng hoặc quá dung lượng. |
| **Xác nhận xóa tài khoản** | `/settings` | Đăng nhập | Chọn *Xóa hẳn* hoặc *Ẩn danh hóa* tài liệu, nêu dữ liệu bị xóa và dữ liệu phải giữ lại. |
| **Rút đồng ý** | `/settings` | Đăng nhập | Nêu hệ quả: các tính năng cần tài khoản bị chặn, vẫn tìm, xem, tải công khai được. |
| **Lý do từ chối** | `/admin/moderation` | Admin | Chọn một lý do và nói rõ hơn, cả hai bắt buộc, trước khi chuyển sang `rejected`. |
| **Khóa tài khoản** | `/admin/users` | Admin | Chọn mức xử lý (Cảnh cáo / Khóa tạm 7–30 ngày / Khóa vĩnh viễn / Mở khóa), nhập lý do bắt buộc, gỡ avatar. |
| **Thêm, sửa môn học** | `/admin/courses` | Admin | Mã, tên, tên tắt, tín chỉ, trường; báo lỗi ngay tại ô. |
| **Xác nhận xử lý hồ sơ** | `/admin/takedown` | Admin | Hỏi lại trước khi bác yêu cầu, khôi phục hoặc gỡ hẳn, nút ghi đúng việc sẽ làm. |

#### E. Trang hệ thống & Trạng thái chung
| Trang / Trạng thái | Quyền truy cập | Thành phần chính |
| :--- | :--- | :--- |
| **Trang 404** | Công khai | Báo không tìm thấy trang hoặc tài liệu không còn hiển thị, ô tìm kiếm, nút về trang chủ. |
| **Trang lỗi** | Công khai | Thông báo lỗi ngắn gọn, nút thử lại, nút về trang chủ; không lộ chi tiết kỹ thuật. |
| **Trạng thái trống** | Theo trang chứa | Nói rõ chưa có dữ liệu và gợi ý bước tiếp theo (VD: môn chưa có tài liệu thì hiện nút Yêu cầu tài liệu). |
| **Trạng thái đang tải** | Theo trang chứa | Khung chờ (skeleton) cho danh sách và trình xem, tiến trình khi ghép ảnh và tải file lên. |
| **Chia sẻ & Tìm kiếm** | Công khai | Mỗi trang công khai có tiêu đề, mô tả, địa chỉ chuẩn riêng; ảnh xem trước 1200 x 630 cho trang chủ, môn học và tài liệu (không ghi người đăng). `sitemap.xml` chỉ gồm trang công khai, `robots.txt` chặn khu cần đăng nhập và quản trị. Còn dữ liệu mẫu thì cả web đặt noindex. |

---

## Stage 2: Hoàn thiện trải nghiệm & Cộng đồng

*Mục tiêu: Tăng mức độ gắn kết sau khi MVP ổn định và đã xác nhận xong các vấn đề pháp lý (NĐ 147/2024).*

### 1. Chức năng bổ sung
- **Mở rộng định dạng & Tối ưu file:** Tự động chuyển **PPTX / DOCX $\rightarrow$ PDF** (cần worker riêng), tạo ảnh thumbnail trang đầu, nén file PDF scan nặng.
- **Thông báo (Notifications):** Báo qua email/web khi tài liệu được duyệt, bị tạm ẩn, hoặc môn theo dõi có tài liệu mới.
- **Cá nhân hóa:** Theo dõi môn học, lịch sử xem gần đây.

### 2. Màn hình / Dashboard bổ sung ở Frontend
| Route / Vị trí | Thành phần |
| :--- | :--- |
| `/notifications` (hoặc Chuông trên Navbar) | Danh sách thông báo duyệt bài, Takedown, tài liệu mới từ môn theo dõi. |
| `/library` *(Mở rộng)* | Thêm mục **Lịch sử xem gần đây** và **Môn học tôi đang theo dõi**. |
| `/admin/analytics` | Thống kê từ khóa được tìm nhiều nhưng chưa có kết quả (môn thiếu tài liệu theo yêu cầu của người dùng đã có ở `/admin/requests`, Stage 1). |

---

## Stage 3: Hệ sinh thái mở rộng (Tầm nhìn dài hạn)

*Mục tiêu: Kết nối các dịch vụ trong hệ sinh thái (`docs`, `market`, `date`...) và mở rộng hạ tầng.*

1. **SSO (Đăng nhập 1 lần):** Dùng chung tài khoản và session trên các subdomain của hệ sinh thái.
2. **Tìm kiếm sâu & AI hỗ trợ:** Tìm kiếm nội dung bên trong file PDF (OCR), tóm tắt tài liệu dài.
3. **Nâng cấp hạ tầng:** Tách worker xử lý file nặng sang VPS riêng nếu vượt hạn mức miễn phí của Vercel/Neon.
