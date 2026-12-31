<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/logo-dark.svg">
  <img src="docs/design/logo/logo.svg" alt="Logo VNUDocs" height="96">
</picture>

# VNUDocs

Kho tài liệu học tập mở cho mọi người tại **[vnudocs.id.vn](https://vnudocs.id.vn)**, tổng hợp từ nhiều nguồn và do sinh viên **Đại học Quốc gia Hà Nội (ĐHQGHN — VNU)** đóng góp. Ai cũng tìm, xem và tải tài liệu `published` mà không cần đăng nhập; tài khoản dùng email trường được phép chỉ cần khi đóng góp, tương tác hoặc báo cáo.
Hỗ trợ danh mục **12 trường/đơn vị trực thuộc ĐHQGHN** (`UET`, `HUS`, `USSH`, `ULIS`, `UEB`, `UED`, `VJU`, `UMP`, `UL`, `HSB`, `IS`, `SIS`).
*(Dự án độc lập, phi thương mại — không phải kênh chính thức của ĐHQGHN.)*

</div>

## Nguồn tài liệu và trách nhiệm

- Tài liệu trên VNUDocs được **tổng hợp từ rất nhiều nguồn**: bài người dùng tự soạn, tài liệu sưu tầm và tài liệu đã chia sẻ công khai ở nơi khác. VNUDocs không nhận là tác giả hay chủ sở hữu, và không thể xác minh nguồn gốc của từng tài liệu.
- **VNUDocs CHỈ LÀ BÊN ĐỨNG GIỮA.** Trong phạm vi pháp luật cho phép, VNUDocs **không chịu trách nhiệm** nếu tài liệu do người dùng đăng tải có vấn đề. **Người đăng tự chịu trách nhiệm và tự xử lý.**
- Tác giả hoặc chủ sở hữu muốn gỡ tài liệu thì gửi yêu cầu tại [vnudocs.id.vn/takedown](https://vnudocs.id.vn/takedown), không cần tài khoản.

Nội dung đầy đủ: [Điều khoản sử dụng](./docs/legal/terms.md), [Quy chuẩn nội dung](./docs/legal/guidelines.md), [Chính sách gỡ bỏ](./docs/legal/takedown.md).

## Tính năng chính

- **Xem & tìm kiếm mở:** tìm nhanh môn học/tài liệu tiếng Việt không dấu, duyệt theo trường/kỳ/loại, đọc trực tiếp PDF (`PDF.js`), Markdown và mã nguồn có tô màu cú pháp.
- **Đóng góp & kiểm duyệt:** tải thẳng lên R2 qua Presigned URL, kiểm tra magic bytes/UTF-8, chống trùng lặp bằng SHA-256, cam kết bản quyền theo từng tài liệu, duyệt trước khi công khai (`pending` -> `published`/`rejected`), so sánh tài liệu trong trang quản trị. Mỗi tệp tối đa 25 MB; ảnh JPG, PNG được ghép thành PDF. Ảnh đại diện tối đa 2 MB.
- **Tương tác & bảng xếp hạng:** vote, lưu tài liệu (bookmark), yêu cầu tài liệu theo môn, đếm lượt tải 1 lần/tài khoản, bảng xếp hạng ẩn danh theo lựa chọn (mặc định tắt).
- **Thông báo & góp ý:** bảng thông báo gồm tin từ VNUDocs (kèm ảnh hoặc video) và tin của riêng tài khoản; thư góp ý kèm tối đa 3 ảnh, cần đăng nhập để gửi.
- **Quản trị:** tổng quan việc cần làm và số liệu, duyệt bài, gỡ bỏ và báo cáo, môn học, yêu cầu tài liệu, tài khoản, thư góp ý, thông báo. Bảng dài cuộn trong khung, tên cột đứng yên. Trang an ninh xem yêu cầu bị chặn, đăng nhập, nhật ký thao tác quản trị và tự kiểm tra cấu hình.
- **Pháp lý & an toàn:** tách 2 ô đồng ý độc lập, nhật ký `consent_logs`, xuất dữ liệu, xóa tài khoản (giữ lựa chọn xóa hoặc ẩn danh tài liệu), quy trình Takedown/phản đối (đóng xong hồ sơ cuối cùng thì tài liệu tự hiện lại hoặc bị gỡ), lượt dọn hằng ngày xóa tiếp tệp tài liệu còn sót, chế tài 3 mức, Turnstile, rate limit trên PostgreSQL, lọc PII trên Sentry.

## Tech Stack

- **Fullstack & UI:** Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS v4, Astryx (`@astryxdesign/core` + theme `vnudocs`)
- **Trình xem tài liệu:** `pdfjs-dist`, `pdf-lib`, `react-markdown` (`remark-gfm`), `highlight.js`
- **Xác thực & Kiểm chứng:** Better Auth (Google OAuth, lọc domain phía server), Zod, Cloudflare Turnstile
- **Cơ sở dữ liệu:** PostgreSQL (Neon, 15 migrations `0000`–`0014`) + Drizzle ORM
- **Lưu trữ tệp:** Cloudflare R2 (Private Bucket + Presigned URL ngắn hạn)
- **Triển khai & Vận hành** gồm Vercel (`sin1`, cron `/api/maintenance`, Bot Protection), Sentry và GitHub Actions. Nhánh Neon Preview tự hết hạn sau 6 giờ. Production cần xác nhận thủ công.

## Bắt đầu nhanh (local)

Chỉ dùng tài nguyên thử nghiệm của bạn khi chạy cục bộ. Giữ khóa trong `.env.local` và xem [hướng dẫn báo lỗi bảo mật](./SECURITY.md) trước khi gửi báo cáo.

Cần Node.js 24 trở lên (CI dùng 26).

### Chỉ xem giao diện

Không cần cơ sở dữ liệu, Google hay R2.

1. Chạy `npm ci`, sao chép `.env.example` thành `.env.local`.
2. Đặt `NEXT_PUBLIC_MOCK_SESSION=true`.
3. Chạy `npm run dev` rồi mở http://localhost:3000. Ô "Vai xem thử" ở góc màn hình đổi giữa khách, sinh viên, tài khoản bị khóa và quản trị viên.

Chế độ này dùng dữ liệu mẫu, chỉ chạy với `npm run dev`. Các API vẫn cần cơ sở dữ liệu, nên ô tìm nhanh sẽ báo lỗi.

### Chạy đầy đủ

1. Chạy `npm ci`, sao chép `.env.example` thành `.env.local` rồi điền:

   | Biến | Dùng để |
   | --- | --- |
   | `DATABASE_URL` | Kết nối Neon qua pooler, ứng dụng dùng khi chạy |
   | `DATABASE_URL_DIRECT` | Kết nối trực tiếp tới cùng database, dùng khi migrate |
   | `BETTER_AUTH_SECRET` | Khóa ký phiên, chuỗi ngẫu nhiên ít nhất 32 byte |
   | `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | Địa chỉ của web, ở máy là `http://localhost:3000` |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google, callback là `<địa chỉ web>/api/auth/callback/google` |
   | `ALLOWED_EMAIL_DOMAINS` | Domain email được đăng nhập, cách nhau bằng dấu phẩy. Bỏ biến này thì dùng danh sách trong [domains.ts](./src/modules/auth/domains.ts) |
   | `R2_*` | Bucket R2 riêng tư chứa tệp, cần bật CORS cho PUT và GET |
   | `CRON_SECRET` | Bảo vệ `/api/maintenance` |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Chống bot, bắt buộc trên production |
   | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | Báo lỗi, không bắt buộc |

2. Tạo bảng và dữ liệu danh mục. Hai lệnh này ghi vào database trong `.env.local`, nên kiểm tra kỹ địa chỉ trước khi chạy:

   ```bash
   node --env-file=.env.local node_modules/drizzle-kit/bin.cjs migrate
   node --env-file=.env.local --import tsx src/db/seed.ts
   ```

   `npm run db:migrate` và `npm run db:seed` không tự đọc `.env.local`, chỉ dùng khi biến môi trường đã có sẵn.

3. Đặt `NEXT_PUBLIC_MOCK_SESSION=false` rồi chạy `npm run dev`.

Tài khoản mới luôn là sinh viên. Quyền quản trị được cấp trực tiếp trong database, ở cột `role` của bảng `users`. Sau mỗi lần kéo mã mới có thêm migration, chạy lại lệnh migrate.

Cách cấu hình R2 và chi tiết khác: [docs/BACKEND.md](./docs/BACKEND.md).

### Scripts kiểm tra

| Lệnh | Mục đích |
| --- | --- |
| `npm run typecheck` | Sinh route types và kiểm tra TypeScript (`tsc --noEmit`) |
| `npm run lint` | Kiểm tra ESLint |
| `npm run theme:check` | Kiểm tra bản build theme Astryx |
| `npm test` | Chạy bộ test Vitest. Test tích hợp chỉ chạy khi có `VNU_TEST_URL` trỏ tới PostgreSQL tạm |
| `./test-local.ps1` | Windows có PostgreSQL trong PATH: tự tạo database tạm rồi chạy đủ test |
| `npm run build` | Build production + quét dữ liệu mẫu (`postbuild`) |

## Triển khai (CI/CD)

- **CI & Preview** chạy kiểm tra PR và push lên `main` trên Node 26 và PostgreSQL 18. PR nội bộ hoặc lần chạy tay trên `main` đủ điều kiện sẽ có Vercel Preview với nhánh Neon riêng tối đa 6 giờ. Xem [quy trình dọn nhánh](docs/CI-CD.md).
- **Production:** tắt auto-deploy từ Git trên Vercel; phát hành thủ công qua `Actions -> Production -> Run workflow -> main` với SHA 40 ký tự đã qua CI cùng xác nhận `migrations_ready` và `approve`. Chi tiết xem [docs/CI-CD.md](./docs/CI-CD.md).

## Cấu trúc thư mục

```text
VNUDocs/
├── .github/workflows/          # ci.yml (CI + Preview), production.yml (phát hành thủ công)
├── docs/
│   ├── design/                 # Bản vẽ giao diện đã duyệt (HTML), minh họa và logo (SVG)
│   ├── legal/                  # Văn bản pháp lý v1.1 (terms, privacy, takedown, guidelines)
│   ├── API_CONTRACT.md         # Hợp đồng API cho frontend
│   ├── BACKEND.md              # Kiến trúc backend và hướng dẫn chạy
│   ├── CI-CD.md                # Quy trình Preview, phát hành thủ công và rollback
│   ├── COURSE-CONFLICTS.md     # Đối chiếu xung đột mã học phần
│   ├── ERD.md                  # Sơ đồ cơ sở dữ liệu
│   ├── FEATURES_AND_SCREENS.md # Đặc tả chức năng & màn hình theo từng stage
│   └── SHARED-COURSES.md       # Quy ước học phần dùng chung liên trường
├── assets/fonts/               # Phông chữ để vẽ ảnh chia sẻ
├── public/                     # Tài nguyên tĩnh (bao gồm assets PDF.js)
├── scripts/                    # Script kiểm tra build (vd. check-sample-data.mjs)
├── src/
│   ├── app/
│   │   ├── (auth)/             # Đăng nhập & onboarding (chọn trường + 2 ô consent)
│   │   ├── (legal)/            # Trang /terms, /privacy, /takedown, /guidelines
│   │   ├── (main)/             # Trang chủ, tìm kiếm, môn học, tài liệu, thư viện, BXH, upload, cài đặt
│   │   ├── admin/              # Tổng quan, duyệt bài, báo cáo, takedown, tài khoản, môn học, yêu cầu, góp ý, thông báo, an ninh
│   │   └── api/                # Route Handlers (auth, search, upload, documents, account, admin, takedown, announcements, feedback, visit, health, maintenance)
│   ├── modules/                # Nghiệp vụ theo từng miền (service, repository, schema, types)
│   │   ├── admin/              # Quản trị tổng quan, thống kê, người dùng, trường & môn học
│   │   ├── auth/               # Better Auth, Google OAuth, lọc domain, rate limit auth
│   │   ├── document/           # Tải lên, xác nhận SHA-256, xem/tải xuống, dọn file tạm
│   │   ├── feedback/           # Thư góp ý và hộp thư quản trị
│   │   ├── interaction/        # Vote, bookmark, yêu cầu tài liệu, bảng xếp hạng
│   │   ├── moderation/         # Duyệt, từ chối, khôi phục và gỡ tài liệu
│   │   ├── notice/             # Thông báo của web và của tài khoản
│   │   ├── report/             # Tiếp nhận và xử lý báo cáo vi phạm
│   │   ├── search/             # Snapshot danh mục môn học và tìm kiếm
│   │   ├── security/           # Báo cáo an ninh, nhật ký, tự kiểm tra cấu hình
│   │   ├── takedown/           # Quy trình gỡ bỏ, phản đối và tranh chấp
│   │   ├── user/               # Hồ sơ, nickname, avatar, consent, xuất & xóa tài khoản
│   │   └── visit/              # Đếm người truy cập mỗi ngày
│   ├── components/             # Giao diện dùng chung (PDF/Markdown/Code viewer, Glass, Navbar...)
│   ├── db/                     # Kết nối Neon + Drizzle (schema, catalog, seed, migrations 0000–0014)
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

## Bản quyền

Phần này nói về mã nguồn. Quyền đối với tài liệu học tập trên web thuộc về tác giả và chủ sở hữu của từng tài liệu.

Copyright (c) 2026 Unify. All rights reserved. Mã nguồn được công khai nhằm mục đích tham khảo, minh bạch vận hành và giới thiệu dự án; vui lòng không sao chép hay triển khai lại thành dự án riêng khi chưa có sự đồng ý bằng văn bản. Chi tiết xem [LICENSE](./LICENSE).
