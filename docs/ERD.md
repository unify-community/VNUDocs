# Mô hình dữ liệu

[Schema Drizzle](../src/db/schema.ts) và các migration trong [src/db/migrations](../src/db/migrations) là nguồn định nghĩa **19 bảng**. Subject tương ứng courses. Category dùng khóa type khớp với DocumentType bên FE (kèm `label`, `requires_evidence`). Quan hệ nhiều–nhiều giữa tài liệu và tag đi qua document_tags. `user_sanctions` lưu lịch sử cảnh cáo/khóa 3 mức và khiếu nại mở khóa.

~~~mermaid
erDiagram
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
    rate_limits {
      text key PK
      int count
      timestamp expires
    }
~~~

verifications dùng cho xác thực. rate_limits lưu khóa HMAC của đối tượng giới hạn và thao tác. Hai bảng độc lập với khóa ngoại người dùng. consent_logs giữ lịch sử theo phiên bản, đặt user_id thành NULL khi xóa tài khoản. Khóa ghép ngăn trùng vote, bookmark, tag và yêu cầu môn cho cùng cặp đối tượng.
