# Quy Ước Git (Branch & Commit)

Tài liệu này quy định cách đặt tên branch và viết commit message thống nhất cho dự án **VNUDocs**.

---

## 1. Quy Ước Đặt Tên Branch

### Nhánh chính
- `main`: Nhánh production, chỉ chứa code ổn định đã kiểm thử. Không push trực tiếp lên nhánh này.
- `dev` *(tùy chọn)*: Nhánh tích hợp các tính năng trước khi merge vào `main`.

### Công thức đặt tên branch làm việc
```text
<type>/<short-description>
```
*(Nếu có quản lý theo Issue/Task, có thể dùng: `<type>/<issue-id>-<short-description>`, ví dụ: `feat/12-auth-vnu`)*

- Toàn bộ dùng **chữ thường** (`lowercase`), **không dấu**.
- Các từ nối với nhau bằng **dấu gạch ngang (`-`)**, không dùng khoảng trắng hay dấu gạch dưới (`_`).
- Ngắn gọn, súc tích (2–4 từ mô tả đúng công việc).

---

## 2. Quy Ước Commit (Conventional Commits)

### Công thức chung
```text
<type>: <mô tả ngắn gọn việc đã làm>
```
*(Có thể thêm phạm vi nếu cần: `<type>(<scope>): <mô tả>`, ví dụ: `feat(auth): check @vnu.edu.vn domain`)*

- Dùng **chữ thường** ở `<type>`, theo sau là dấu hai chấm và một khoảng trắng (`: `).
- Viết ngắn gọn, bắt đầu bằng động từ nguyên thể (add, fix, update, remove...).

---

## 3. Danh sách `<type>` chuẩn (dùng chung cho Branch & Commit)

| Type | Ý nghĩa | Ví dụ Branch | Ví dụ Commit |
| :--- | :--- | :--- | :--- |
| `feat` | Tính năng mới | `feat/pdf-viewer` | `feat: add pdf.js document viewer` |
| `fix` | Sửa lỗi (bug) | `fix/r2-cors` | `fix: resolve r2 presigned url cors error` |
| `docs` | Tài liệu (`README`, spec...) | `docs/development-spec` | `docs: update development spec for vnu scope` |
| `refactor` | Tối ưu code, không đổi tính năng | `refactor/search-query` | `refactor: simplify course search query` |
| `style` | Sửa UI/CSS, format code | `style/navbar-mobile` | `style: adjust pdf viewer toolbar on mobile` |
| `chore` | Cài package, config, CI/CD | `chore/setup-drizzle` | `chore: install drizzle orm and neon driver` |
