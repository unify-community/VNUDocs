# Học phần dùng chung

Migration `0006_shared_courses` giữ nguyên URL và khóa ngoại cũ. Trong SQL, bảng
`courses` là bảng liên kết trường với học phần, tương ứng `schoolCourses` trong
Drizzle. `course_listing` là view đọc, không lưu thêm bản sao tên.

## Khóa và phụ thuộc hàm

| Quan hệ | Khóa ứng viên | Thuộc tính được xác định |
| --- | --- | --- |
| course_definitions | (code, namespace) | name |
| courses | slug hoặc (school, code) | các thuộc tính còn lại, gồm credits và namespace |
| course_semesters | (course_slug, position) hoặc (course_slug, semester) | semester hoặc position |

Với các phụ thuộc trên, các quan hệ đạt BCNF. Mã học phần đứng riêng không xác định tên.
Mỗi trường có tối đa một phiên bản cho mỗi mã. Nếu tín chỉ khác nhau theo khóa
tuyển sinh trong cùng trường, cần bổ sung quan hệ chương trình và khóa trước khi nhập.

## Quy tắc sử dụng

- `local:<trường>` hiển thị là `SCHOOL_SPECIFIC`. Hai môn trùng tên hoặc mã vẫn độc lập.
- `VNU_COMMON` dùng cho sáu mã trong danh sách đã đối chiếu. `VNU` là nguồn
  tài liệu chung, không dùng trong hồ sơ. Chọn môn thuộc nguồn này khi tải lên
  tài liệu cấp ĐHQGHN. Chọn môn của trường khi tải tài liệu riêng của trường.
- `SHARED` liên kết các trường đã xác nhận cho FLF1107 và THL1057.
- Bộ lọc theo slug lấy các tài liệu đã duyệt cùng cặp (code, namespace).
  Lọc theo trường sẽ thu hẹp kết quả theo nguồn. Mỗi tài liệu chỉ lưu một slug.
  Học kỳ, bí danh và yêu cầu tài liệu vẫn theo từng slug.
- Khi mở rộng danh mục, cập nhật `src/db/shared.json` cho seed mới và tạo
  migration cho bản ghi hiện hữu. Không sửa migration đã chạy. Thao tác thêm
  môn của quản trị viên mặc định tạo môn riêng. Đổi tên hoặc mã dùng chung
  phải qua cập nhật tập trung để tránh ảnh hưởng các trường khác.
