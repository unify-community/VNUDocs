<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/logo-dark.svg">
  <img src="docs/design/logo/logo.svg" alt="Logo VNUDocs" height="96">
</picture>

# VNUDocs

Kho tài liệu học tập mở cho mọi người tại **[vnudocs.id.vn](https://vnudocs.id.vn)**, do sinh viên **Đại học Quốc gia Hà Nội (ĐHQGHN — VNU)** đóng góp. Ai cũng tìm, xem và tải tài liệu `published` mà không cần đăng nhập; tài khoản dùng email trường được phép chỉ cần khi đóng góp, tương tác hoặc báo cáo.
Hỗ trợ danh mục **12 trường/đơn vị trực thuộc ĐHQGHN** (`UET`, `HUS`, `USSH`, `ULIS`, `UEB`, `UED`, `VJU`, `UMP`, `UL`, `HSB`, `IS`, `SIS`).
*(Dự án độc lập, phi thương mại — không phải kênh chính thức của ĐHQGHN.)*

</div>

## Tính năng chính

- **Xem & tìm kiếm mở:** tìm nhanh môn học/tài liệu tiếng Việt không dấu, duyệt theo trường/kỳ/loại, đọc trực tiếp PDF (`PDF.js`), Markdown và mã nguồn có tô màu cú pháp.
- **Đóng góp & kiểm duyệt:** tải thẳng lên R2 qua Presigned URL, kiểm tra magic bytes/UTF-8, chống trùng lặp bằng SHA-256, cam kết bản quyền theo từng tài liệu, duyệt trước khi công khai (`pending` -> `published`/`rejected`), so sánh tài liệu trong trang quản trị.
- **Tương tác & bảng xếp hạng:** vote, lưu tài liệu (bookmark), yêu cầu tài liệu theo môn, đếm lượt tải 1 lần/tài khoản, bảng xếp hạng ẩn danh theo lựa chọn (mặc định tắt).
- **Pháp lý & an toàn:** tách 2 ô đồng ý độc lập, nhật ký `consent_logs`, xuất dữ liệu, xóa tài khoản (giữ lựa chọn xóa hoặc ẩn danh tài liệu), quy trình Takedown/phản đối, chế tài 3 mức, Turnstile, rate limit trên PostgreSQL, lọc PII trên Sentry.

## Tech Stack

- **Fullstack & UI:** Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS v4, Astryx (`@astryxdesign/core` + theme `vnudocs`)
- **Trình xem tài liệu:** `pdfjs-dist`, `pdf-lib`, `react-markdown` (`remark-gfm`), `highlight.js`
- **Xác thực & Kiểm chứng:** Better Auth (Google OAuth, lọc domain phía server), Zod, Cloudflare Turnstile
- **Cơ sở dữ liệu:** PostgreSQL (Neon, 12 migrations `0000`–`0011`) + Drizzle ORM
- **Lưu trữ tệp:** Cloudflare R2 (Private Bucket + Presigned URL ngắn hạn)
- **Triển khai & Vận hành:** Vercel (`sin1`, cron `/api/maintenance`, Bot Protection), Sentry, GitHub Actions (CI trên Node 26 + PostgreSQL 18, Preview Neon 24h, phát hành production thủ công)

## Bắt đầu nhanh (local)

1. Cài phụ thuộc:
   ```bash
   npm install
   ```
2. Sao chép `.env.example` thành `.env.local` và điền biến môi trường (`DATABASE_URL`, `DATABASE_URL_DIRECT`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `R2_*`, `CRON_SECRET`, `ALLOWED_EMAIL_DOMAINS`).
   - Trên production bắt buộc cấu hình thêm `NEXT_PUBLIC_TURNSTILE_SITE_KEY` và `TURNSTILE_SECRET_KEY`.
   - Danh sách `ALLOWED_EMAIL_DOMAINS` mặc định (xem [auth.service.ts](./src/modules/auth/auth.service.ts)): `vnu.edu.vn`, `hus.edu.vn`, `sv.ussh.edu.vn`, `st.vju.ac.vn`, `gdscptit.dev`, `hsb.edu.vn`, `uet.edu.vn`, `ueb.edu.vn`, `ulis.vnu.edu.vn`, `vnuis.edu.vn`. Nếu đặt biến này trên Vercel, giá trị đó sẽ ghi đè mặc định trong code.
3. Khởi tạo schema & dữ liệu danh mục:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
4. Chạy dev server:
   ```bash
   npm run dev
   ```

### Scripts kiểm tra

| Lệnh | Mục đích |
| --- | --- |
| `npm run typecheck` | Sinh route types và kiểm tra TypeScript (`tsc --noEmit`) |
| `npm run lint` | Kiểm tra ESLint |
| `npm run theme:check` | Kiểm tra bản build theme Astryx |
| `npm test` | Chạy bộ test Vitest |
| `npm run build` | Build production + quét dữ liệu mẫu (`postbuild`) |

## Triển khai (CI/CD)

- **CI & Preview:** mọi PR và push lên `main` chạy kiểm tra trên Node 26 + PostgreSQL 18; PR nội bộ hoặc chạy tay `Actions -> CI -> Run workflow -> main` sẽ tạo nhánh Neon Preview riêng (hết hạn sau 24 giờ) và deploy bản Preview Vercel.
- **Production:** tắt auto-deploy từ Git trên Vercel; phát hành thủ công qua `Actions -> Production -> Run workflow -> main` với SHA 40 ký tự đã qua CI cùng xác nhận `migrations_ready` và `approve`. Chi tiết xem [docs/CI-CD.md](./docs/CI-CD.md).

## Cấu trúc thư mục

```text
VNUDocs/
├── .github/workflows/          # ci.yml (CI + Preview), production.yml (phát hành thủ công)
├── docs/
│   ├── design/                 # Bản vẽ giao diện đã duyệt (HTML), minh họa và logo (SVG)
│   ├── legal/                  # Văn bản pháp lý v1.0 (terms, privacy, takedown, guidelines)
│   ├── API_CONTRACT.md         # Hợp đồng API cho frontend
│   ├── BACKEND.md              # Kiến trúc backend và hướng dẫn chạy
│   ├── CI-CD.md                # Quy trình Preview, phát hành thủ công và rollback
│   ├── COURSE-CONFLICTS.md     # Đối chiếu xung đột mã học phần
│   ├── ERD.md                  # Sơ đồ cơ sở dữ liệu
│   ├── FEATURES_AND_SCREENS.md # Đặc tả chức năng & màn hình theo từng stage
│   └── SHARED-COURSES.md       # Quy ước học phần dùng chung liên trường
├── public/                     # Tài nguyên tĩnh (bao gồm assets PDF.js)
├── scripts/                    # Script kiểm tra build (vd. check-sample-data.mjs)
├── src/
│   ├── app/
│   │   ├── (auth)/             # Đăng nhập & onboarding (chọn trường + 2 ô consent)
│   │   ├── (legal)/            # Trang /terms, /privacy, /takedown, /guidelines
│   │   ├── (main)/             # Trang chủ, tìm kiếm, môn học, tài liệu, thư viện, BXH, upload, cài đặt
│   │   ├── admin/              # Tổng quan, duyệt bài, báo cáo, takedown, người dùng, môn học, yêu cầu
│   │   └── api/                # Route Handlers (auth, search, upload, documents, account, admin, takedown, health, maintenance)
│   ├── modules/                # Nghiệp vụ theo từng miền (service, repository, schema, types)
│   │   ├── admin/              # Quản trị tổng quan, thống kê, người dùng, trường & môn học
│   │   ├── auth/               # Better Auth, Google OAuth, lọc domain, rate limit auth
│   │   ├── document/           # Tải lên, xác nhận SHA-256, xem/tải xuống, dọn file tạm
│   │   ├── interaction/        # Vote, bookmark, yêu cầu tài liệu, bảng xếp hạng
│   │   ├── moderation/         # Duyệt, từ chối, khôi phục và gỡ tài liệu
│   │   ├── report/             # Tiếp nhận và xử lý báo cáo vi phạm
│   │   ├── search/             # Snapshot danh mục môn học và tìm kiếm
│   │   ├── takedown/           # Quy trình gỡ bỏ, phản đối và tranh chấp
│   │   └── user/               # Hồ sơ, nickname, avatar, consent, xuất & xóa tài khoản
│   ├── components/             # Giao diện dùng chung (PDF/Markdown/Code viewer, Glass, Navbar...)
│   ├── db/                     # Kết nối Neon + Drizzle (schema, catalog, seed, migrations 0000–0011)
│   ├── lib/                    # Client API, CSP, Turnstile, Sentry, HTTP/R2/quota/rate-limit
│   └── themes/vnudocs/         # Nguồn và bản build theme Astryx
├── .env.example                # Mẫu biến môi trường
├── vercel.json                 # Region sin1 và cron /api/maintenance
├── DESIGN.md                   # Hệ thống thiết kế
├── DEVELOPMENT.md              # Đặc tả kỹ thuật & lộ trình phát triển
└── CONTRIBUTING.md             # Quy ước Git branch & commit
```

## Tài liệu

- [Kiến trúc backend và hướng dẫn chạy](./docs/BACKEND.md)
- [Sơ đồ dữ liệu](./docs/ERD.md)
- [Hợp đồng API cho frontend](./docs/API_CONTRACT.md)
- [Quy trình CI/CD và phát hành](./docs/CI-CD.md)
- [Đặc tả chức năng & màn hình](./docs/FEATURES_AND_SCREENS.md)
- [Học phần dùng chung liên trường](./docs/SHARED-COURSES.md)
- [Hệ thống thiết kế](./DESIGN.md)
- [Đặc tả phát triển](./DEVELOPMENT.md)
- [Quy ước Git](./CONTRIBUTING.md)
- [Tài liệu pháp lý](./docs/legal/)
