<!-- [NỘI BỘ - XÓA KHỐI NÀY TRƯỚC KHI ĐĂNG LÊN WEB]
CHECKLIST TRƯỚC KHI CÔNG BỐ:
1. Điền thông tin thật vào toàn bộ các chỗ [...].
2. Nghĩa vụ pháp lý theo Luật BVDLCN 91/2025/QH15 & NĐ 356/2025/NĐ-CP:
   - Lập và nộp Hồ sơ đánh giá tác động xử lý dữ liệu cá nhân (DPIA) và Hồ sơ đánh giá tác động chuyển dữ liệu cá nhân ra nước ngoài trong vòng 60 ngày kể từ ngày đầu tiên xử lý/chuyển dữ liệu (có mẫu dành cho cá nhân — hỏi luật sư để nộp đúng).
3. Kiểm tra kỹ thuật thực tế: Đảm bảo Sentry tắt PII (sendDefaultPii: false, filter IP/email/cookie ở beforeSend) đúng như cam kết ở Mục 4.
-->

# Chính Sách Bảo Mật & Xử Lý Dữ Liệu Cá Nhân

**Ngày cập nhật:** `[Ngày/Tháng/Năm]` — **Ngày có hiệu lực:** `[Ngày/Tháng/Năm]` — **Phiên bản:** `v1.0`

Chính sách này giải thích cách **VNUDocs** thu thập, sử dụng, lưu trữ, bảo vệ và xử lý dữ liệu cá nhân của bạn theo quy định của **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** và **Nghị định số 356/2025/NĐ-CP**.

---

## 1. Thông tin Bên kiểm soát & Xử lý dữ liệu

| Thông tin | Chi tiết |
| :--- | :--- |
| **Người vận hành** | Tổ chức **Unify** |
| **Tư cách vận hành** | Tổ chức vận hành độc lập, phi thương mại |
| **Email liên hệ về dữ liệu cá nhân** | `Sovereignos.contact@gmail.com` |
| **Địa chỉ liên hệ** | `[Địa chỉ liên hệ]` |

## 2. Phạm vi độ tuổi & Nguyên tắc thu thập

- VNUDocs chỉ phục vụ người dùng từ **đủ 16 tuổi trở lên**. Chúng tôi không cố ý thu thập dữ liệu của trẻ em dưới 16 tuổi. Nếu phát hiện tài khoản thuộc người dưới 16 tuổi (ví dụ học sinh phổ thông sử dụng email cùng hệ thống), chúng tôi sẽ khóa và xóa dữ liệu tài khoản đó.
- Chúng tôi áp dụng nguyên tắc **thu thập tối thiểu**, chia thành 3 nhóm đối tượng tách biệt:

### 2.1. Nhóm A — Thành viên có tài khoản VNU (Tải tài liệu lên, vote, lưu, yêu cầu tài liệu, báo cáo)
| Loại dữ liệu | Chi tiết | Mục đích |
| :--- | :--- | :--- |
| **Thông tin định danh** | Email VNU, tên hiển thị (hoặc nickname ẩn danh), Trường thành viên / Khoa / Khóa | Xác thực email VNU khi tạo tài khoản, hiển thị hồ sơ và bảng xếp hạng (trường không giới hạn tài liệu được xem) |
| **Ảnh đại diện (tùy chọn)** | Ảnh bạn tự tải lên, đã cắt vuông, thu nhỏ và xóa metadata (gồm vị trí GPS) ngay trên trình duyệt trước khi gửi. Chúng tôi không lấy ảnh từ tài khoản Google của bạn | Hiển thị cạnh nickname của bạn |
| **Dữ liệu kỹ thuật** | Địa chỉ IP, nhật ký truy cập (access log) | Bảo vệ an ninh hệ thống, chống tấn công/spam |
| **Cookie** | Cookie phiên đăng nhập (session) | Duy trì trạng thái đăng nhập (không dùng cookie quảng cáo) |
| **Lịch sử hoạt động** | Lịch sử tải lên/tải xuống, vote, bookmark, lịch sử đồng ý điều khoản (`consent_logs`) | Chống lạm dụng (rate limit), vận hành tính năng, lưu bằng chứng đồng ý |
| **Điểm, thứ hạng & Yêu cầu tài liệu** | Điểm đóng góp, thứ hạng trên bảng xếp hạng, các môn học bạn đã gửi yêu cầu tài liệu | Ghi nhận đóng góp, xác định môn học đang thiếu tài liệu |

**Hiển thị công khai (tùy chọn):** Theo mặc định, bạn **không** xuất hiện trên bảng xếp hạng. Chỉ khi bạn tự chọn "Hiện tôi trên bảng xếp hạng", **nickname và trường** của bạn, cùng điểm và thứ hạng, mới được hiển thị công khai tại `/leaderboard`, kể cả với người không đăng nhập. Bạn có thể bật hoặc tắt lựa chọn này bất kỳ lúc nào trong trang **Cài đặt tài khoản** (`/settings`).

**Ảnh đại diện hiện công khai:** Nếu bạn tải ảnh đại diện lên, ảnh hiện công khai ở những nơi có nickname của bạn, kể cả với người không đăng nhập. Nếu muốn ẩn danh, bạn **không nên** dùng ảnh khuôn mặt hoặc ảnh có thể nhận ra bạn. Bạn có thể đổi hoặc xóa ảnh bất kỳ lúc nào trong `/settings`.

*Đối với Nhóm A, VNUDocs **không** thu thập số CCCD/CMND, số điện thoại, địa chỉ nhà, thông tin tài chính hay dữ liệu nhạy cảm.*

### 2.2. Nhóm B — Người gửi yêu cầu Gỡ bỏ bản quyền hoặc Phản đối (theo Điều 114 NĐ 17/2023/NĐ-CP)
Khi một cá nhân/tổ chức nộp hồ sơ yêu cầu gỡ bỏ nội dung vi phạm bản quyền hoặc nộp hồ sơ phản đối việc tạm gỡ theo quy định pháp luật sở hữu trí tuệ, chúng tôi bắt buộc thu thập thông tin hồ sơ gồm:
- Họ tên, địa chỉ liên hệ, email, số điện thoại.
- Số giấy tờ tùy thân (CCCD/CMND/Hộ chiếu), văn bản ủy quyền (nếu là người đại diện).
- Chứng cứ chứng minh quyền sở hữu hợp pháp và nội dung cam kết trách nhiệm pháp lý.

*Dữ liệu Nhóm B chỉ được sử dụng cho mục đích giải quyết yêu cầu Takedown, chuyển tiếp cho bên liên quan theo đúng quy trình luật định và làm chứng cứ đối chiếu khi có tranh chấp.*

### 2.3. Nhóm C — Khách truy cập (Tìm, xem, tải tài liệu không đăng nhập)
| Loại dữ liệu | Chi tiết | Mục đích |
| :--- | :--- | :--- |
| **Dữ liệu kỹ thuật** | Địa chỉ IP, nhật ký truy cập (access log), lượt tải theo IP | Chống lạm dụng (rate limit), bảo vệ an ninh hệ thống |

*Khách truy cập không phải cung cấp email, họ tên hay thông tin trường. Dữ liệu Nhóm C được lưu tối đa **90 ngày** như nêu tại Mục 5.*

## 3. Căn cứ pháp lý & Mục đích xử lý dữ liệu

Chúng tôi xử lý dữ liệu cá nhân dựa trên các căn cứ sau:
1. **Sự đồng ý rõ ràng của chủ thể dữ liệu:** Được xác nhận tự nguyện thông qua ô checkbox tách biệt khi đăng nhập lần đầu, khi đổi phiên bản chính sách và khi tải lên từng tài liệu.
2. **Thực hiện nghĩa vụ pháp lý:** Lưu giữ bằng chứng giải quyết tranh chấp bản quyền, xử lý yêu cầu của cơ quan nhà nước có thẩm quyền và báo cáo sự cố an toàn dữ liệu theo luật định.
3. **Đối với dữ liệu của khách truy cập (Nhóm C):** `[xác nhận với luật sư]`.

Mục đích xử lý dữ liệu (bắt buộc để cung cấp dịch vụ):
- Xác thực email VNU khi tạo tài khoản và vận hành các tính năng cốt lõi của kho tài liệu.
- Kiểm soát tần suất truy cập (rate limit), phát hiện và ngăn chặn hành vi phá hoại hệ thống.
- Giải quyết yêu cầu gỡ bỏ nội dung, khiếu nại và thực thi quyền của chủ thể dữ liệu.

Chúng tôi **KHÔNG** bán, cho thuê hoặc chia sẻ dữ liệu cá nhân cho mục đích tiếp thị, quảng cáo thương mại.

## 4. Bên thứ ba tiếp nhận dữ liệu & Chuyển dữ liệu ra nước ngoài

Để vận hành hệ thống phi thương mại, dữ liệu của bạn được lưu trữ và xử lý trên hạ tầng của các nhà cung cấp đặt **máy chủ ở nước ngoài** (kết nối được mã hóa TLS khi truyền tải):

| Bên thứ ba | Vai trò | Dữ liệu tiếp cận | Vị trí máy chủ |
| :--- | :--- | :--- | :--- |
| **Google LLC** (Google OAuth) | Xác thực tài khoản email | Email VNU, tên hiển thị Google | Hoa Kỳ / Toàn cầu |
| **Vercel Inc.** | Máy chủ chạy ứng dụng web | Địa chỉ IP, session, request log | Hoa Kỳ / Edge toàn cầu |
| **Neon Inc.** | Lưu trữ cơ sở dữ liệu PostgreSQL | Dữ liệu tài khoản, metadata, vote, yêu cầu tài liệu, `consent_logs`, `takedown_requests` | `[Khu vực máy chủ đã chọn khi tạo Neon]` |
| **Cloudflare Inc.** (R2 & DNS) | Lưu trữ tệp tài liệu và ảnh đại diện (Private Bucket), DNS | Tệp tài liệu đã tải lên, ảnh đại diện (nếu có), truy vấn DNS, địa chỉ IP | Toàn cầu |
| **Sentry** (Functional Software Inc.) | Theo dõi lỗi kỹ thuật ứng dụng | Stack trace lỗi kỹ thuật (**đã tắt gửi PII** — không gửi email, tên, IP, cookie) | Hoa Kỳ |

Ngoài các bên trên, chúng tôi chỉ cung cấp dữ liệu khi có yêu cầu bằng văn bản từ cơ quan nhà nước có thẩm quyền theo quy định pháp luật Việt Nam, hoặc chuyển tiếp hồ sơ Takedown/phản đối cho các bên tranh chấp theo đúng Điều 114 Nghị định 17/2023/NĐ-CP.

## 5. Thời hạn lưu trữ & Xử lý khi xóa tài khoản

| Loại dữ liệu | Thời hạn lưu trữ |
| :--- | :--- |
| **Địa chỉ IP & Access log / Rate limit log** (gồm lượt tải của khách truy cập) | Lưu trữ tối đa **`90 ngày`**, sau đó tự động xóa hoặc ẩn danh hóa |
| **Thông tin tài khoản đang hoạt động** | Lưu giữ trong suốt thời gian tài khoản tồn tại |
| **Tệp tài liệu bị từ chối (`rejected`)** | Giữ **30 ngày** để người đăng sửa và gửi lại, quá hạn thì tự động xóa tệp |
| **Bằng chứng đồng ý (`consent_logs`)** | Giữ tối thiểu **`[X năm — xác nhận với luật sư]`** sau khi rút đồng ý/xóa tài khoản để chứng minh tính hợp pháp của quá trình xử lý trước đó |
| **Hồ sơ Takedown (`takedown_requests`)** | Giữ tối thiểu **`[X năm — xác nhận với luật sư]`** để đối chiếu pháp lý khi có tranh chấp bản quyền |
| **Lệnh khóa của tài khoản đã xóa** (mã băm email, mức khóa, lý do, ngày mở khóa) | Chỉ giữ khi tài khoản bị xóa lúc đang bị khóa: khóa tạm thời giữ đến ngày mở khóa, khóa vĩnh viễn giữ trong thời gian lệnh khóa còn hiệu lực |
| **Bản sao lưu dự phòng (Database Backup)** | Tự động hết hạn và bị ghi đè/xóa theo chu kỳ **`30 ngày`** |

**Khi bạn bấm Xóa tài khoản tại trang Cài đặt:**
- Email, tên hiển thị, ảnh đại diện, liên kết Google OAuth và toàn bộ session đăng nhập được **xóa ngay lập tức**.
- Nếu tài khoản đang bị khóa, chúng tôi giữ lại **mã băm** của email (không đọc ngược ra email) cùng lệnh khóa, chỉ để áp lại lệnh khóa khi email đó đăng ký lại. Bạn vẫn có quyền khiếu nại theo Mục 3.3 của Điều khoản sử dụng.
- Đối với tài liệu bạn đã đăng (không đang trong tranh chấp Takedown): bạn được quyền chọn **Xóa hẳn** hoặc **Ẩn danh hóa** (gắn nhãn `"Người dùng đã xóa tài khoản"`). Tài liệu đang có tranh chấp sẽ được ẩn khỏi người dùng khác và giữ lại cho đến khi xử lý xong tranh chấp.

## 6. Quy trình thông báo sự cố vi phạm dữ liệu cá nhân

Trong trường hợp phát hiện sự cố lộ, mất hoặc truy cập trái phép dữ liệu cá nhân có khả năng gây thiệt hại cho người dùng, người vận hành VNUDocs cam kết:
1. Áp dụng ngay các biện pháp kỹ thuật để cô lập, ngăn chặn và khắc phục sự cố.
2. Thông báo cho **Cơ quan chuyên trách bảo vệ dữ liệu cá nhân** và **các chủ thể dữ liệu bị ảnh hưởng** chậm nhất trong vòng **72 giờ** kể từ thời điểm phát hiện sự cố, nêu rõ tính chất sự cố, dữ liệu bị ảnh hưởng và biện pháp khắc phục.

## 7. Quyền của bạn, Thời hạn xử lý & Cơ quan khiếu nại

Theo **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15** và **Điều 5 Nghị định 356/2025/NĐ-CP**, bạn có đầy đủ các quyền sau:
1. **Quyền được biết** về hoạt động xử lý dữ liệu của mình.
2. **Quyền đồng ý / Rút lại sự đồng ý** (việc rút lại sự đồng ý không ảnh hưởng đến tính hợp pháp của việc xử lý trước thời điểm rút).
3. **Quyền xem (truy cập)** và **Quyền chỉnh sửa** dữ liệu cá nhân.
4. **Quyền xóa** dữ liệu cá nhân.
5. **Quyền hạn chế xử lý** và **Quyền phản đối xử lý** dữ liệu cá nhân.
6. **Quyền yêu cầu cung cấp dữ liệu cá nhân** của chính mình.
7. **Quyền khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường thiệt hại** theo quy định pháp luật khi có hành vi vi phạm quyền đối với dữ liệu cá nhân.

**Thời hạn tiếp nhận và giải quyết yêu cầu:**

| Loại yêu cầu | Thời hạn tiêu chuẩn | Gia hạn tối đa |
| :--- | :--- | :--- |
| **Phản hồi xác nhận đã tiếp nhận yêu cầu** | **2 ngày làm việc** | — |
| **Xem / Chỉnh sửa dữ liệu cá nhân** | **10 ngày** | Được gia hạn **tối đa 01 lần** (có thông báo lý do) nếu trường hợp phức tạp |
| **Cung cấp dữ liệu cá nhân** | **10 ngày** *(xác nhận lại thời hạn cụ thể theo NĐ 356/2025 với luật sư)* | Được gia hạn **tối đa 01 lần** |
| **Rút lại sự đồng ý / Hạn chế / Phản đối xử lý** | **15 ngày** | Được gia hạn **tối đa 01 lần** |
| **Xóa dữ liệu cá nhân** | **20 ngày** (hoặc **30 ngày** nếu có liên quan đến bên thứ ba lưu trữ) | Được gia hạn **tối đa 01 lần** |

- **Cách thực hiện quyền:** Sử dụng chức năng tại trang **Cài đặt tài khoản** hoặc gửi yêu cầu tới email `Sovereignos.contact@gmail.com`.
- **Cơ quan tiếp nhận khiếu nại, tố cáo:** Nếu không hài lòng với cách giải quyết của VNUDocs, bạn có quyền khiếu nại, tố cáo tới **Cơ quan chuyên trách bảo vệ dữ liệu cá nhân — Cục An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao (A05), Bộ Công an**, hoặc khởi kiện tại Tòa án có thẩm quyền và yêu cầu bồi thường thiệt hại theo quy định pháp luật Việt Nam.
