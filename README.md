# VNUDocs

Nền tảng chia sẻ và lưu trữ tài liệu học tập nội bộ dành cho sinh viên **Đại học Quốc gia Hà Nội (VNU)**.
*(Dự án độc lập, phi thương mại — không phải kênh chính thức của ĐHQGHN.)*

## Tech Stack

- **Fullstack:** Next.js (App Router), TypeScript, Tailwind CSS
- **Xác thực:** Better Auth (Google OAuth, giới hạn email VNU)
- **Cơ sở dữ liệu:** PostgreSQL (Neon) + Drizzle ORM
- **Lưu trữ tệp:** Cloudflare R2 (Private Bucket + Presigned URL)
- **Triển khai & Vận hành:** Vercel, Sentry, GitHub Actions

## Cấu trúc thư mục

```text
VNUDocs/
├── docs/legal/                 # Tài liệu pháp lý (điều khoản, bảo mật, takedown, quy chuẩn)
├── public/                     # Tài nguyên tĩnh
├── src/
│   ├── app/
│   │   ├── (auth)/             # Đăng nhập & onboarding (chọn trường + 2 ô consent)
│   │   ├── (legal)/            # Trang /terms, /privacy, /takedown, /guidelines
│   │   ├── (main)/             # Trang chủ, tìm kiếm, môn học, xem tài liệu, upload, cài đặt
│   │   ├── admin/              # Duyệt bài (pending -> published) & xử lý takedown
│   │   └── api/                # auth, upload, documents, account, courses, takedown, admin, health
│   ├── components/             # Giao diện dùng chung (PDF/Markdown/Code viewer, Navbar...)
│   ├── db/                     # Kết nối Neon + Drizzle (schema, seed, migrations)
│   └── lib/                    # Cấu hình auth, r2, rate-limit, validators, env
├── .env.example                # Mẫu biến môi trường
├── DEVELOPMENT.md              # Đặc tả kỹ thuật & lộ trình phát triển
└── CONTRIBUTING.md             # Quy ước Git branch & commit
```

## Tài liệu

- [Đặc tả phát triển](./DEVELOPMENT.md)
- [Quy ước Git](./CONTRIBUTING.md)
- [Tài liệu pháp lý](./docs/legal/)
