# Hợp đồng API cho FE

Tiền tố /api, cùng origin, JSON và cookie Better Auth. [Client helper](../src/lib/client-api.ts) hỗ trợ đăng nhập Google, onboarding và tải lên. Xem kiểu [Document, User, Report](../src/lib/types.ts). Đây là hợp đồng đã triển khai để FE đối chiếu, chưa có xác nhận từ nhóm FE.

| Endpoint | Đầu vào | Kết quả |
|---|---|---|
| POST /auth/sign-in/social | Gọi signIn() để SDK chuyển đến Google | Quay lại / với cookie |
| GET /account | Phiên đăng nhập | 200 hồ sơ có ready, trường hồ sơ có thể null trước onboarding |
| POST /account | Hồ sơ và hai lựa chọn bên dưới | 200 hồ sơ đã cập nhật |
| POST /account/avatar | `{filename, sizeBytes}` (png/jpg/webp, tối đa 5 MiB) | 201 `{url, mime, ticket}` |
| POST /account/avatar/confirm | `{ticket}` sau khi PUT ảnh lên `url` | 200 `{avatarUrl}` |
| DELETE /account/avatar | Phiên đăng nhập | 204 rỗng (xóa ảnh trên R2) |
| GET /users/{id}/avatar | Công khai | 307 redirect tới presigned GET ngắn hạn (hoặc 404) |
| GET /courses | Công khai | 200 Course[] |
| POST /upload | Metadata bên dưới | 201 `{id,url,mime,evidenceUrl?,evidenceMime?,status:"uploading"}` |
| POST /upload/{id}/confirm | Chủ upload, trong 15 phút | 200 `{id,status:"pending"}` |
| GET /documents | q, courseSlug, status, offset, limit | 200 mảng Document kèm tags và downloadCount |
| PATCH /documents/{id} | Admin gửi {"status":"published"} hoặc {"status":"rejected","reason":"Trùng bài"} | 200 {id,status} |
| GET /documents/{id}/download | Published công khai, pending dành cho admin | 200 {url,expiresIn:60} |
| POST /documents/{id}/reports | {"reason":"wrong_information","details":"Sai môn"} | 201 {id,status:"open"} |
| DELETE /documents/{id} | Chủ bài hoặc admin | 204 rỗng |

## Onboarding

~~~json
{"school":"UET","faculty":"CNTT","cohort":"K70","nickname":"An","terms":true,"privacy":true,"showOnLeaderboard":false}
~~~

Hai ô terms và privacy bắt buộc, tách riêng và không tick sẵn. Ô showOnLeaderboard là tùy chọn độc lập, mặc định tắt với tài khoản mới. Bỏ qua trường này khi cập nhật sẽ giữ lựa chọn hiện có. Các trường văn bản từ 1 đến 100 ký tự. Chọn UET, HUS, USSH hoặc OTHER. Sau onboarding tải lại trang để cập nhật SessionProvider.

## Upload

~~~json
{"courseSlug":"uet-cs1058","title":"Ôn tập cây","type":"note","filename":"tree.md","sizeBytes":128,"copyright":true,"tags":["CTDL"],"studyTerm":"HK1","lecturer":"Giảng viên A"}
~~~

Dùng courseSlug lấy từ danh mục. type nhận exam, slide, lab, note. File 1 byte đến 25 MiB. PDF phải bắt đầu bằng %PDF-, các đuôi md, txt, py, java, cpp, c, js, ts phải là UTF-8. Ảnh cần ghép thành PDF trước khi gửi. Với `slide` và `exam`, bắt buộc gửi thêm `evidence` (`{filename, sizeBytes}`, đuôi `pdf/png/jpg/jpeg/webp`, tối đa 5 MiB) và có thể kèm `permissionNote` (tối đa 500 ký tự). Nếu response có `evidenceUrl`, PUT file bằng chứng lên đó với `Content-Type: evidenceMime` trước khi gọi confirm. tags tối đa 10 phần tử, lecturer và studyTerm tùy chọn. Lấy copyright từ checkbox của từng file.

Trong 300 giây, PUT trực tiếp File tới url với Content-Type bằng mime trả về. Trình duyệt tự đặt Content-Length. Sau PUT thành công gọi confirm để server copy, kiểm tra file (và tính SHA-256 `file_hash`, kiểm tra bằng chứng nếu có) rồi ghi consent trong giao dịch cùng trạng thái pending. Admin duyệt trước khi khách tìm thấy. GET /documents mặc định published, offset 0, limit 20 (1–100). q tối đa 100 ký tự, tìm không dấu theo tiêu đề, tên môn, alias, tag và hỗ trợ mã môn. Chỉ admin được dùng status=pending. `GET /documents/{id}/download` tăng `downloadCount` cho bài `published`.

Các API nghiệp vụ trả lỗi dạng {"error":"ACCESS_DENIED"}. Mã 400 dữ liệu sai, 401 thiếu phiên, 403 sai origin hoặc thiếu quyền, 404 không khả dụng, 409 xung đột, 415 sai nội dung file, 429 vượt giới hạn, 500 lỗi dịch vụ. Rate limit mỗi phút là 10 lần khởi tạo upload mỗi tài khoản và 60 lượt cấp URL tải mỗi tài khoản hoặc IP khách trên Vercel. Ngoài Vercel khách dùng chung bộ đếm.
