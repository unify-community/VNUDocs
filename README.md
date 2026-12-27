<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/logo-dark.svg">
  <img src="docs/design/logo/logo.svg" alt="Logo VNUDocs" height="96">
</picture>

# VNUDocs

Kho tài liệu học tập mở cho mọi người, do sinh viên **Đại học Quốc gia Hà Nội (VNU)** đóng góp. Ai cũng tìm, xem và tải được tài liệu mà không cần đăng nhập; chỉ cần email VNU khi muốn đóng góp.
Chạy thử nghiệm với **UET** trước, **HUS** và **USSH** bổ sung sau.
*(Dự án độc lập, phi thương mại — không phải kênh chính thức của ĐHQGHN.)*

</div>

## Tech Stack

- **Fullstack:** Next.js (App Router), TypeScript, Tailwind CSS
- **Xác thực:** Better Auth (Google OAuth, chỉ tài khoản đóng góp cần email VNU)
- **Cơ sở dữ liệu:** PostgreSQL (Neon) + Drizzle ORM
- **Lưu trữ tệp:** Cloudflare R2 (Private Bucket + Presigned URL)
- **Triển khai & Vận hành:** Vercel, Sentry, GitHub Actions

## Cấu trúc thư mục

```text
VNUDocs/
├── docs/
│   ├── design/                 # Bản vẽ giao diện đã duyệt (HTML) và logo (SVG)
│   ├── FEATURES_AND_SCREENS.md # Đặc tả chức năng & màn hình frontend theo từng stage
│   └── legal/                  # Tài liệu pháp lý (điều khoản, bảo mật, takedown, quy chuẩn)
├── public/                     # Tài nguyên tĩnh
├── src/
│   ├── app/
│   │   ├── (auth)/             # Đăng nhập & onboarding (chọn trường + 2 ô consent)
│   │   ├── (legal)/            # Trang /terms, /privacy, /takedown, /guidelines
│   │   ├── (main)/             # Trang chủ, tìm kiếm, môn học, xem tài liệu, bảng xếp hạng, upload, cài đặt
│   │   ├── admin/              # Duyệt bài (pending -> published/rejected), takedown, môn học, yêu cầu tài liệu
│   │   └── api/                # Route Handlers nhận HTTP, gọi module và trả kết quả
│   ├── modules/                # Mỗi module có service, repository, schema và types
│   │   ├── auth/               # Google, Better Auth, phiên đăng nhập
│   │   ├── user/               # Hồ sơ, đồng ý và quyền truy cập
│   │   ├── document/           # Tải lên, xác nhận, tải xuống và dọn file tạm
│   │   ├── search/             # Danh mục môn học và tìm tài liệu
│   │   ├── report/             # Tiếp nhận báo cáo
│   │   └── moderation/         # Duyệt, từ chối và gỡ tài liệu
│   ├── components/             # Giao diện dùng chung (PDF/Markdown/Code viewer, Navbar...)
│   ├── db/                     # Kết nối Neon + Drizzle (schema, seed, migrations)
│   └── lib/                    # Client API, kiểu dùng chung, HTTP, R2 và giới hạn truy cập
├── .env.example                # Mẫu biến môi trường
├── DEVELOPMENT.md              # Đặc tả kỹ thuật & lộ trình phát triển
└── CONTRIBUTING.md             # Quy ước Git branch & commit
```

## Tài liệu

- [Kiến trúc backend và hướng dẫn chạy](./docs/BACKEND.md)
- [Sơ đồ dữ liệu](./docs/ERD.md)
- [Hợp đồng API cho frontend](./docs/API_CONTRACT.md)

- [Đặc tả phát triển](./DEVELOPMENT.md)
- [Đặc tả chức năng & màn hình](./docs/FEATURES_AND_SCREENS.md)
- [Quy ước Git](./CONTRIBUTING.md)
- [Tài liệu pháp lý](./docs/legal/)
