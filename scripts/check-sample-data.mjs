// Chạy sau mỗi lần build: bản gửi tới trình duyệt không được có dữ liệu mẫu.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const markers = [
  "sinhvienmau",
  "ben-mau",
  "tai-lieu-mau",
  "vnudocs:mock-",
  "2027-06-20T12:00:00+07:00",
  "src/lib/data/mock/",
  "src/lib/data/sample.ts",
];
const folders = [
  // Mọi tệp trình duyệt tải về.
  { folder: ".next/static", pattern: /./ },
  { folder: ".next/server", pattern: /./ },
  { folder: "public", pattern: /./ },
];

const found = [];
let count = 0;
for (const { folder, pattern } of folders) {
  if (!existsSync(folder)) {
    console.error(`Không thấy ${folder}. Chạy next build trước.`);
    process.exit(1);
  }
  const entries = readdirSync(folder, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !pattern.test(entry.name)) continue;
    const file = path.join(entry.parentPath, entry.name);
    const content = readFileSync(file, "utf8");
    count += 1;
    for (const marker of markers) {
      if (file.includes(marker) || content.includes(marker))
        found.push(`${file}: ${marker}`);
    }
  }
}

if (found.length > 0) {
  console.error("Bản build có dữ liệu mẫu:");
  for (const line of found) console.error(`  ${line}`);
  process.exit(1);
}
console.log(`Đã quét ${count} tệp, không phát hiện dấu hiệu dữ liệu mẫu.`);
