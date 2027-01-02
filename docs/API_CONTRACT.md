# Hợp đồng API cho FE

Tiền tố /api, cùng origin, JSON và cookie Better Auth. [Client helper](../src/lib/client-api.ts) hỗ trợ đăng nhập Google, onboarding và tải lên. Xem kiểu [Document, User, Report](../src/lib/types.ts). Đây là hợp đồng đã triển khai để FE đối chiếu, chưa có xác nhận từ nhóm FE.

| Endpoint | Đầu vào | Kết quả |
|---|---|---|
| POST /auth/sign-in/social | Gọi signIn(next) để SDK chuyển đến Google | Quay lại trang next với cookie, tài khoản mới sang /onboarding. Email không thuộc VNU về /login?error=domain, lỗi khác về /login?error=failed, cả hai giữ nguyên next |
| GET /account | Phiên đăng nhập | 200 hồ sơ có ready, trường hồ sơ có thể null trước onboarding |
| POST /account | Hồ sơ và hai lựa chọn bên dưới. Dùng cho thiết lập lần đầu và đồng ý lại | 200 hồ sơ đã cập nhật. Đã đồng ý phiên bản hiện hành thì không ghi thêm `consent_logs`. Tài khoản bị khóa chỉ đồng ý lại được, gửi kèm hồ sơ khác hồ sơ đang có thì 403. 409 NICKNAME_TAKEN khi nickname đã có người dùng, không phân biệt hoa thường. 409 NICKNAME_COOLDOWN khi đổi nickname chưa đủ 7 ngày kể từ lần đổi trước; lần đặt đầu tiên không tính |
| PATCH /account | Đã đồng ý điều khoản. Gửi một hoặc nhiều trong `school`, `faculty`, `cohort`, `nickname`, `showOnLeaderboard` | 200 hồ sơ đã cập nhật, không ghi `consent_logs`. `nicknameUnlockAt` là lúc được đổi nickname tiếp, null là đổi được ngay. 409 NICKNAME_COOLDOWN như trên. Tài khoản bị khóa chỉ gửi được `{"showOnLeaderboard":false}`, còn lại 403 |
| POST /account/avatar | `{filename, sizeBytes}` (png/jpg/webp, tối đa 2 MiB) | 201 `{url, mime, ticket}` |
| POST /account/avatar/confirm | `{ticket}` sau khi PUT ảnh lên `url` | 200 `{avatarUrl}` |
| DELETE /account/avatar | Phiên đăng nhập | 204 rỗng (xóa ảnh trên R2) |
| GET /users/{id}/avatar | Công khai | 307 redirect tới presigned GET ngắn hạn (hoặc 404) |
| GET /courses | Công khai | 200 Course[] kèm requestCount |
| PUT, DELETE /courses/{slug}/request | Thành viên gửi hoặc hủy yêu cầu tài liệu | 204 |
| GET /account/requests | Thành viên, kể cả đang bị khóa, limit, offset | 200 mảng {courseSlug,createdAt} |
| GET /account/bookmarks | Thành viên, kể cả đang bị khóa, limit, offset | 200 mảng như [DocumentView](../src/lib/data/types.ts) (kèm `course`, `uploaderNickname`, `upvotes`, `downvotes`, `extension`) và `savedAt`, chỉ gồm bài công khai |
| GET /account/consent | Có phiên, kể cả đang bị khóa | 200 lịch sử `consent_logs` (limit, offset) |
| DELETE /account/consent | Có phiên, kể cả đang bị khóa | 204, rút đồng ý xử lý dữ liệu cá nhân và tắt hiển thị trên bảng xếp hạng |
| GET /account/export | Có phiên, kể cả đang bị khóa | 200 file JSON xuất dữ liệu cá nhân |
| DELETE /account | `{documents: "delete" \| "anonymize"}` | 204, xóa tài khoản/session/avatar; tài liệu đang tranh chấp bị ẩn & giữ tới khi đóng hồ sơ (chọn `delete` thì sau đó gỡ hẳn, chọn `anonymize` thì đăng lại nếu bên yêu cầu bị bác). Kho tệp không xóa được ảnh đại diện hay ảnh góp ý thì 500 và tài khoản còn nguyên để làm lại, `consent_logs` giữ lại với `user_id = NULL` |
| GET /account/documents | Có phiên, `status?`, `limit`, `offset` | 200 tài liệu do người dùng đăng (kèm `rejectionReason`, `hasFile`, `hasOpenTakedown`, `tags`) |
| GET /account/disputes | Có phiên | 200 danh sách hồ sơ tranh chấp trên tài liệu của người đăng, kèm `requesterType` |
| GET /account/disputes/{id} | Chủ tài liệu | 200 chi tiết tranh chấp (gồm `requesterType` và `evidence` của bên yêu cầu, không có thông tin cá nhân của họ) |
| POST /account/disputes/{id}/counter | Chủ tài liệu (luồng B, `hidden`, không phải yêu cầu của cơ quan nhà nước, còn hạn 10 ngày LV) | 200 `{id, status: "countered", counterNotice}` |
| POST /takedown | Công khai (Luồng A hoặc B) | 201 `{id, track, status: "received", receivedAt}`. Gửi lại y hệt khi hồ sơ cũ chưa được xét thì trả về hồ sơ cũ. Chỉ nhận bài published hoặc hidden, còn lại 404 |
| POST /documents/{id}/resubmit | Chủ bài `rejected` (<= 30 ngày, còn file, không tranh chấp) | 200 `{id, status: "pending"}` |
| GET /admin/overview | Admin | 200 `{pendingDocuments, publishedDocuments, openReports, openTakedowns, urgentTakedowns, totalUsers, queue: {documents, reports, cases}}`. `queue` là việc cần làm: 20 bài chờ duyệt và 20 báo cáo gửi trước đứng trước, 100 hồ sơ gỡ bỏ đang mở gấp hơn đứng trước. Không có thông tin cá nhân của bên yêu cầu |
| GET /admin/stats | Admin | 200 [AdminStats](../src/lib/admin-stats.ts): tổng tài liệu đang hiện, lượt tải, thành viên đã lập hồ sơ, số môn có tài liệu, dung lượng, 12 tuần gần nhất theo giờ Việt Nam, đếm theo trạng thái, loại, trường và 5 bài tải nhiều nhất. Không có thông tin cá nhân |
| GET /admin/documents | Admin, `id?`, `limit`, `offset`, `status=pending\|restorable` | 200 hàng chờ duyệt (mặc định) hoặc bài ẩn đủ điều kiện khôi phục, bài gửi trước đứng trước, mỗi dòng như [DocumentView](../src/lib/data/types.ts) (kèm `course`, `uploaderNickname`, `extension`) |
| GET /admin/takedown | Admin, `id?`, `status?`, `track?`, `limit`, `offset` | 200 danh sách hồ sơ, đang mở và gấp hơn đứng trước, kèm `courseCode`, `courseName` và `uploader {id,nickname,school,role,lock,email}` (null khi người đăng đã xóa tài khoản). `email` chỉ dùng để soạn thư báo |
| PATCH /admin/takedown/{id} | Admin, `{action: "hide"\|"restore"\|"remove"\|"dismiss", resolutionNote?, notified?}` | 200 cập nhật trạng thái hồ sơ và tài liệu tương ứng. Việc được làm theo `getAllowedActions` trong [takedown.ts](../src/lib/takedown.ts): 409 COUNTER_OPEN khi gỡ hẳn mà chưa hết hạn phản đối, 400 REJECTION_REASON_REQUIRED khi gỡ hẳn sau phản đối mà thiếu resolutionNote, 409 TAKEDOWN_CONFLICT với việc không hợp trạng thái. `restore` luôn đóng hồ sơ, nhưng chỉ đăng lại bài khi bài đang ẩn và không còn hồ sơ mở nào khác |
| GET /admin/users | Admin, `q?`, `school?`, `limit`, `offset` | 200 người đã thiết lập hồ sơ, `q` tìm theo nickname. `currentTermPoints` là điểm kỳ hiện tại (tối thiểu 0), kể cả khi ẩn khỏi bảng xếp hạng. Không trả email và tên Google |
| GET, POST /admin/users/{id}/sanctions | Admin (`warning` \| `temporary` \| `permanent` \| `lifted`) | 200 lịch sử / 201 `{sanction, lock}`, 403 ADMIN_TARGET khi khóa hoặc cảnh cáo quản trị viên khác |
| GET /admin/users/{id}/documents | Admin, `limit`, `offset` | 200 mọi tài liệu người đó đã gửi, mới nhất trước, gồm cả bài chưa duyệt, bị từ chối, tạm ẩn, đã gỡ; kèm upvote, downvote, lượt tải, lượt lưu. Không trả email và khóa tệp |
| DELETE /admin/users/{id}/avatar | Admin | 204 xóa avatar vi phạm |
| POST /admin/courses, PATCH /admin/courses/{slug} | Admin, khi thêm môn chọn mã trường đã có trong [danh mục](BACKEND.md), trừ `VNU` | 201 / 200 quản lý môn và `aliases`. API không hỗ trợ thêm hoặc đổi tên trường. |
| GET /admin/requests | Admin, `school?`, `limit`, `offset` | 200 môn thiếu xếp theo `requestCount`, kèm `lastRequestedAt` |
| GET /health | Công khai | 200 `{status: "ok", db: "ok"}` (503 nếu lỗi DB) |
| GET /leaderboard | Công khai, term dạng 2026-2, limit, offset | 200 {term,entries} với mỗi dòng gồm rank,userId,nickname,avatarUrl,school,points |
| GET /announcements | Công khai | 200 danh sách thông báo đang hiện, tin ghim đứng trước. `media` là mảng `{id,kind: "image"\|"video",url,alt}`, có thể rỗng. Bộ đệm chung 60 giây |
| GET /announcements/{id}/media/{mediaId} | Công khai với thông báo đang hiện, admin xem được cả bản nháp | 307 tới URL đọc ngắn hạn |
| GET /account/notices | Có phiên | 200 thông báo của tài khoản: duyệt bài, upvote gộp theo bài, vào hoặc rời top 5, cảnh báo |
| POST /account/notices/seen | Có phiên | 204, đánh dấu đã xem tới hiện tại |
| GET, POST /admin/announcements | Admin | Danh sách kể cả bản nháp, hoặc tạo mới. `media` nhận `{id,alt}` (giữ tệp cũ) hoặc `{ticket,alt}` (tệp vừa tải lên): tối đa 8 ảnh, hoặc đúng một video |
| PATCH, DELETE /admin/announcements/{id} | Admin | Sửa, hoặc xóa kèm tệp trên R2 |
| POST /admin/announcements/media | Admin, `{filename,sizeBytes}`. Ảnh tới 5 MB, video MP4 hoặc WebM tới 50 MB | `{url,mime,ticket}`, PUT tệp lên `url` rồi gửi `ticket` khi lưu |
| POST /visit | Công khai, `{id}` là UUID do trình duyệt tự sinh, đổi mỗi ngày | 204, đếm một người một lần mỗi ngày. Chỉ lưu mã băm theo ngày, tạo từ `id` của khách hoặc từ tài khoản đã đăng nhập, không lưu IP |
| POST /feedback/images | Đã hoàn tất hồ sơ, `{filename,sizeBytes}`, ảnh tới 5 MB | 201 `{url,mime,ticket}`, PUT ảnh lên `url` |
| POST /feedback | Đã hoàn tất hồ sơ, `{kind,message,page,images}`. `message` 10 đến 2000 ký tự, `page` là đường dẫn không có query hoặc null, `images` là tối đa 3 `ticket` | 201. Khách nhận 401. Có giới hạn số lần gửi |
| GET /admin/feedback | Admin, `id?`, `status?`, `kind?`, `limit`, `offset` | 200 danh sách [AdminFeedback](../src/lib/feedback.ts) |
| PATCH, DELETE /admin/feedback/{id} | Admin, `{status,note}` | Đổi trạng thái và ghi chú, hoặc xóa hẳn thư kèm ảnh |
| GET /admin/security | Admin, `days` là 7, 30 hoặc 90 | 200 [SecurityReport](../src/lib/security.ts). Không trả IP, email hay giá trị biến môi trường |
| POST /upload | Metadata bên dưới | 201 `{id,url,mime,status:"uploading"}` |
| POST /upload/{id}/confirm | Chủ upload, trong 15 phút | 200 `{id,status:"pending"}` |
| GET /documents | q, courseSlug, status, offset, limit | 200 mảng Document kèm tags, downloadCount, upvotes và downvotes |
| GET /documents/{id} | Công khai, bài published | 200 metadata, lượt tải, phiếu, tags và related (tối đa 6 bài, ưu tiên cùng môn rồi môn trùng tên không dấu ở trường khác) |
| GET /documents/{id}/interaction | Thành viên | 200 {vote,bookmarked}, vote là 1, -1 hoặc null |
| PUT, DELETE /documents/{id}/vote | PUT gửi {"value":1} hoặc {"value":-1}, DELETE bỏ phiếu | 204, 403 SELF_VOTE nếu tự vote |
| PUT, DELETE /documents/{id}/bookmark | Thành viên lưu hoặc bỏ lưu | 204 |
| PATCH /documents/{id} | Admin duyệt pending với {"status":"published","checks":{"readable":true,"allowed":true,"privacy":true}} (bắt buộc xác nhận đọc được và đúng môn/loại, nội dung được phép, không lộ thông tin cá nhân) hoặc từ chối với {"status":"rejected","reason":"Trùng bài"}. Ẩn published với {"status":"hidden","reason":"Cần xác minh"} | 200 {id,status} |
| POST /documents/{id}/restore | Admin khôi phục bài đã duyệt đang ẩn, không có tranh chấp mở | 200 {id,status}, giữ nguyên ngày duyệt |
| GET /admin/reports | Admin, `id?`, status (open, resolved, dismissed, all) mặc định open, limit, offset | 200 danh sách kèm trạng thái bài, nội dung, kết quả xử lý, `courseCode`, `courseName`, `uploaderNickname` và `reporterNickname`. Đang mở đứng trước, gửi trước đứng đầu |
| PATCH /admin/reports/{id} | Admin gửi status (resolved hoặc dismissed) và resolutionNote (1–1000 ký tự) | 200 {id,status,resolvedAt}, 409 nếu không còn mở. Không tự đổi trạng thái tài liệu |
| GET /documents/{id}/download | Published công khai, pending dành cho admin | 200 {url,expiresIn:60}. Mỗi tài khoản chỉ tính một lượt cho mỗi tài liệu, khách tính một lượt trong 30 ngày theo địa chỉ mạng |
| GET /documents/{id}/view | Published công khai. Người đăng mở được bài của mình khi còn tệp. Admin mở được cả bài pending và hidden | 200 {url,expiresIn:60} để trình xem đọc, không cộng lượt tải |
| POST /documents/{id}/reports | {"reason":"wrong_information","details":"Sai môn"}, details tối đa 500 ký tự và chỉ bắt buộc khi reason là other | 201 {id,status:"open"} |
| DELETE /documents/{id} | Chủ bài hoặc admin | 204 rỗng, xóa luôn tệp. Còn hồ sơ gỡ bỏ đang mở thì tệp được giữ tới khi đóng hồ sơ. Hồ sơ đã tạm ẩn bài hoặc đang có phản đối thì 404 |

Các thao tác ghi vote, bookmark và yêu cầu môn dùng chung 60 lượt/phút/tài khoản, gửi báo cáo có 10 lượt/phút/tài khoản. Gửi lại cùng giá trị vote giữ nguyên thời điểm. PUT và DELETE không cần body trừ PUT vote. Thành viên cần hoàn tất onboarding và không bị khóa. Sau khi rút đồng ý, có thể dùng POST /account để đồng ý lại. Phiên đăng nhập vẫn dùng được cho quản lý hồ sơ. Mỗi phút: `POST /account`, rút đồng ý, gửi lại bài và gửi phản đối 10 lượt/tài khoản, `PATCH /account` 20, xuất dữ liệu và xóa tài khoản 5. `GET /documents`, `/documents/{id}`, `/courses` và `/leaderboard` mỗi loại 120 lượt/địa chỉ mạng.

Danh sách cá nhân, báo cáo và bảng xếp hạng mặc định limit 20 (1–100), offset 0 (0–100000). Bảng xếp hạng lấy kỳ hiện tại theo giờ Việt Nam nếu thiếu term, trả 400 nếu kỳ tương lai. Mỗi người một hạng, bằng điểm thì ai đạt số điểm đó trước đứng trên. Thứ hạng tính trước khi phân trang. Tài liệu được duyệt được +5.

## Onboarding

~~~json
{"school":"UET","faculty":"Khoa Công nghệ thông tin","cohort":"K70","nickname":"an.k70","terms":true,"privacy":true,"showOnLeaderboard":false}
~~~

Hai ô terms và privacy bắt buộc, tách riêng và không tick sẵn. Ô showOnLeaderboard là tùy chọn độc lập, mặc định tắt với tài khoản mới. Bỏ qua trường này khi cập nhật sẽ giữ lựa chọn hiện có. faculty phải đúng một tên trong danh sách khoa của trường đó ở [faculties.ts](../src/lib/faculties.ts); riêng OTHER không có danh sách nên tự ghi, từ 1 đến 100 ký tự. PATCH đổi school hoặc faculty mà hai giá trị không khớp thì trả 400. cohort từ 1 đến 100 ký tự. nickname từ 3 đến 24 ký tự, chỉ gồm chữ, số, dấu chấm và gạch dưới. school nhận một trong 13 mã của `schools` trong [labels.ts](../src/lib/labels.ts): UET, HUS, USSH, ULIS, UEB, UED, VJU, UMP, UL, HSB, IS, SIS, OTHER. Bảng schools phải có đủ 13 mã, chạy lại seed nếu database tạo trước đó. Sau onboarding tải lại trang để cập nhật SessionProvider.

## Upload

Tài liệu và avatar dùng chung 10 lượt cấp URL mỗi ngày theo giờ Việt Nam và 250 MB mỗi tài khoản. Lượt đã cấp vẫn tính khi bỏ dở. API trả 429 DAILY_UPLOAD_LIMIT hoặc 409 ACCOUNT_STORAGE_LIMIT khi vượt hạn mức. Dung lượng hệ thống tính cả chỗ dành cho bản sao của file đang upload. Từ 7 GB, API trả thêm storageWarning=true và ghi cảnh báo server. Nếu dự kiến vượt 9 GB, trả 507 STORAGE_FULL. Phép tính dựa trên metadata PostgreSQL, không bao gồm object ngoài ứng dụng và không giới hạn hóa đơn Cloudflare.

~~~json
{"courseSlug":"uet-cs1058","title":"Ôn tập cây","type":"note","filename":"tree.md","sizeBytes":128,"copyright":true,"tags":["CTDL"],"studyTerm":"HK1","lecturer":"Giảng viên A"}
~~~

Dùng courseSlug lấy từ danh mục. type nhận exam, lab, note. File 1 byte đến 25 MiB. PDF phải bắt đầu bằng %PDF-, Markdown (md, markdown) và mã nguồn phải là UTF-8. Danh sách đuôi mã nguồn lấy từ [upload-files.ts](../src/lib/upload-files.ts), dùng chung với ô chọn tệp. Ảnh cần ghép thành PDF trước khi gửi. tags tối đa 10 phần tử, lecturer và studyTerm tùy chọn. Lấy copyright từ checkbox của từng file.

Có thể gửi thêm `sha256` (64 ký tự hex viết thường) khi xin URL để kiểm tra trùng trước khi PUT. Server luôn tự tính lại từ bản sao khi xác nhận. Cả hai bước trả HTTP 409 nếu trùng tệp đã đăng (`FILE_PUBLISHED` kèm `publicDocumentId`), đang chờ duyệt (`FILE_PENDING`) hoặc đã ẩn/gỡ (`FILE_DUPLICATE`). Chỉ bài công khai trả ID. Bài bị từ chối có thể gửi lại nếu chưa có bản trùng đang được giữ. Kiểm tra áp dụng trên mọi môn.

Trước khi chạy migration 0011 trên Neon, kiểm tra bằng SQL sau. Nếu có kết quả, cần xem xét các bản trùng trước khi tạo chỉ mục. Migration không xóa tài liệu. Tệp cũ chưa có hash cần được tính bổ sung từ kho lưu trữ để tham gia đối chiếu.

```sql
SELECT file_hash, count(*) FROM documents
WHERE file_hash IS NOT NULL AND status IN ('pending','published','hidden','removed')
GROUP BY file_hash HAVING count(*) > 1;
```

Trong 300 giây, PUT trực tiếp File tới url với Content-Type bằng mime trả về. Trình duyệt tự đặt Content-Length. Sau PUT thành công gọi confirm để server copy, kiểm tra file (và tính SHA-256 `file_hash`) rồi ghi consent trong giao dịch cùng trạng thái pending. Admin duyệt trước khi khách tìm thấy. GET /documents mặc định published, offset 0, limit 20 (1–100). q tối đa 100 ký tự, tìm không dấu theo tiêu đề, tên môn, alias, tag và hỗ trợ mã môn. Chỉ admin được dùng status=pending. `GET /documents/{id}/download` tăng `downloadCount` cho bài `published`.

Các API nghiệp vụ trả lỗi dạng {"error":"ACCESS_DENIED"}. Mã 400 dữ liệu sai, 401 thiếu phiên, 403 sai origin hoặc thiếu quyền, 404 không khả dụng, 409 xung đột, 415 sai nội dung file, 429 vượt giới hạn, 500 lỗi dịch vụ. Rate limit mỗi phút là 10 lần khởi tạo upload mỗi tài khoản và 60 lượt cấp URL tải, 120 lượt cấp URL xem mỗi tài khoản hoặc IP khách trên Vercel. Lượt tải và lượt xem đếm riêng. Ngoài Vercel khách dùng chung bộ đếm.
