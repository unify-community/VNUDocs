# Mô hình dữ liệu

[Schema Drizzle](../src/db/schema.ts) và các migration trong [src/db/migrations](../src/db/migrations) là nguồn định nghĩa **35 bảng**. Subject tương ứng courses. Category dùng khóa type khớp với DocumentType bên FE (kèm `label`). Quan hệ nhiều–nhiều giữa tài liệu và tag đi qua document_tags. `user_sanctions` lưu lịch sử cảnh cáo/khóa 3 mức và khiếu nại mở khóa.

~~~mermaid
erDiagram
    users ||--o{ avatar_uploads : user_id
    courses ||--o{ course_semesters : course_slug
    document_formats ||--o{ file_extensions : format
    file_extensions ||--o{ documents : extension
    consent_versions ||--o{ consent_logs : doc_type_version
    takedown_requests ||--o{ takedown_evidence : takedown_id
    schools ||--o{ courses : school
    schools o|--o{ users : school
    users ||--o{ accounts : user_id
    users ||--o{ sessions : user_id
    users o|--o{ user_sanctions : user_id
    users o|--o{ user_sanctions : actor_id
    courses ||--o{ course_aliases : course_slug
    courses ||--o{ documents : course_slug
    categories ||--o{ documents : type
    users o|--o{ documents : uploader_id
    users o|--o{ documents : reviewer_id
    users o|--o{ documents : removed_by
    documents ||--o{ document_tags : document_id
    tags ||--o{ document_tags : tag
    documents ||--o{ reports : document_id
    users o|--o{ reports : reporter_id
    users o|--o{ reports : resolved_by
    users o|--o{ consent_logs : user_id
    documents o|--o{ consent_logs : document_id
    documents ||--o{ takedown_requests : document_id
    users o|--o{ takedown_requests : handler_id
    users ||--o{ document_requests : user_id
    courses ||--o{ document_requests : course_slug
    users ||--o{ votes : user_id
    documents ||--o{ votes : document_id
    users ||--o{ bookmarks : user_id
    documents ||--o{ bookmarks : document_id
    users {
      text id PK
      text email UK
      text role
      text school FK
      boolean show_on_leaderboard
    }
    documents {
      text extension FK
      uuid id PK
      text course_slug FK
      text type FK
      text title
      text uploader_id FK
      text reviewer_id FK
      text object_key UK
      document_status status
    }
    reports {
      uuid id PK
      uuid document_id FK
      text reporter_id FK
      text reason
      text status
    }
    verifications {
      text id PK
      text identifier
      timestamp expires_at
    }
    announcements {
      uuid id PK
      text title
      text category
      jsonb media
      boolean is_pinned
      timestamp published_at
      timestamp expires_at
      text author_id FK
    }
    rank_notices {
      uuid id PK
      text user_id FK
      text term
      text kind
      int rank
    }
    notice_reads {
      text user_id PK, FK
      timestamp seen_at
    }
    rate_limits {
      text key PK
      int count
      timestamp expires
    }
~~~

## Góp ý, an ninh và truy cập trong migration 0013

- `feedback`: thư của người dùng, thuộc `users`, mất theo tài khoản. `images` giữ khóa tệp trên R2.
- `security_events`: số lần một loại sự kiện xảy ra, gộp theo khung giờ và mã băm của nơi gọi. Giữ 90 ngày.
- `admin_actions`: việc quản trị viên đã làm. Giữ 365 ngày.
- `daily_visitors`: mỗi người một dòng mỗi ngày, chỉ có mã băm và việc đã đăng nhập hay chưa. Giữ 90 ngày.

## Chuẩn hóa trong migration 0005

| Quan hệ | Khóa xác định | Thuộc tính phụ thuộc |
|---|---|---|
| file_extensions | extension | format |
| document_formats | format | mime |
| consent_versions | doc_type, version | purpose |
| course_semesters | course_slug, position | semester |
| takedown_evidence | takedown_id, position | evidence |

Một học kỳ chỉ xuất hiện một lần trong mỗi môn. Cặp (course_slug, semester) là khóa ứng viên thứ hai. Chứng cứ có thể lặp và giữ nguyên thứ tự. API đọc lại hai danh sách theo position. Mỗi phiên bản văn bản giữ mục đích tại thời điểm ban hành. Khi đổi mục đích, tạo phiên bản mới và thêm bản ghi danh mục trước khi cập nhật TERMS_VERSION. Khi hỗ trợ đuôi tệp mới, cập nhật cả file_extensions và bộ kiểm tra tệp.

Các phụ thuộc trên có vế trái là siêu khóa trong quan hệ mới. Trạng thái khóa hiện tại trong users.lock và lịch sử user_sanctions có vòng đời riêng. Hồ sơ yêu cầu và phản đối là bản chụp JSONB tại lúc gửi. Việc lưu JSONB tự nó không chứng minh vi phạm BCNF.

verifications dùng cho xác thực. rate_limits lưu khóa HMAC của đối tượng giới hạn và thao tác. Hai bảng độc lập với khóa ngoại người dùng. consent_logs giữ lịch sử theo phiên bản, đặt user_id thành NULL khi xóa tài khoản. Khóa ghép ngăn trùng vote, bookmark, tag và yêu cầu môn cho cùng cặp đối tượng. document_downloads có khóa ghép (user_id, document_id) nên một tài khoản chỉ được tính một lượt tải cho mỗi tài liệu; xóa tài khoản thì xóa theo, documents.download_count giữ nguyên.
