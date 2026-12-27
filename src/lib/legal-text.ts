/** Đọc văn bản pháp lý viết bằng Markdown trong docs/legal. */

export interface LegalSection {
  id: string;
  title: string;
  level: 2 | 3;
}

export interface LegalText {
  title: string;
  version: string;
  updatedAt: string;
  effectiveAt: string;
  sections: LegalSection[];
  /** Markdown từ sau phần đầu, không còn ghi chú nội bộ. */
  body: string;
}

/** Ghi chú nội bộ nằm trong comment HTML. Thiếu dấu đóng thì bỏ tới hết file. */
const removeComments = (source: string) =>
  source.replace(/<!--[\s\S]*?(?:-->|$)/g, "");

/** Neo không dấu, ví dụ "4.2. Yêu cầu" thành "muc-4-2". */
export function getSectionId(title: string): string {
  const number = /^(\d+(?:\.\d+)*)\./.exec(title)?.[1];
  if (number === undefined) {
    throw new Error(`Mục chưa có số thứ tự: ${title}`);
  }
  return `muc-${number.replaceAll(".", "-")}`;
}

const readField = (header: string, label: string): string => {
  const value = header.split(`**${label}:**`)[1]?.match(/`([^`]+)`/)?.[1];
  if (value === undefined) throw new Error(`Văn bản thiếu “${label}”`);
  return value;
};

export function parseLegalText(source: string): LegalText {
  const text = removeComments(source).replaceAll("\r\n", "\n").trim();
  const [titleLine = "", ...lines] = text.split("\n");
  if (!titleLine.startsWith("# ")) throw new Error("Văn bản thiếu tên");
  const headerIndex = lines.findIndex((line) =>
    line.startsWith("**Ngày cập nhật:**"),
  );
  const header = lines[headerIndex] ?? "";
  const rest = lines.slice(headerIndex + 1);
  // Đường kẻ ngay sau phần đầu không cần khi phần đầu đã tách riêng.
  const ruleIndex = rest.indexOf("---");
  if (ruleIndex !== -1) rest.splice(ruleIndex, 1);

  let isCode = false;
  const sections = rest.flatMap((line): LegalSection[] => {
    if (line.startsWith("```")) isCode = !isCode;
    const match = isCode ? null : /^(##|###) (.+)$/.exec(line);
    const [, marks, title] = match ?? [];
    if (marks === undefined || title === undefined) return [];
    return [{ id: getSectionId(title), title, level: marks === "##" ? 2 : 3 }];
  });

  return {
    title: titleLine.slice(2).trim(),
    version: readField(header, "Phiên bản"),
    updatedAt: readField(header, "Ngày cập nhật"),
    effectiveAt: readField(header, "Ngày có hiệu lực"),
    sections,
    body: rest.join("\n").trim(),
  };
}

export const isPlaceholder = (text: string) => /^\[[^\]]+\]$/.test(text);

/** Các chỗ `[...]` người vận hành còn phải điền, gồm cả chỗ lặp lại. */
export function listPlaceholders(source: string): string[] {
  return [...removeComments(source).matchAll(/`(\[[^\]`]+\])`/g)].flatMap(
    ([, text]) => (text === undefined ? [] : [text]),
  );
}

export interface LegalFlow {
  /** Các bước chung, theo thứ tự. */
  steps: string[];
  /** Hai nhánh sau bước cuối. */
  branches: string[][];
}

const boxCharacters = /[│┌┐└┘┴┬├┤─>]/g;

/**
 * Đọc sơ đồ vẽ bằng ký tự thành danh sách bước, để hiện được trên màn hình hẹp.
 * null khi sơ đồ không theo dạng một dòng rồi rẽ hai nhánh.
 */
export function parseFlow(diagram: string): LegalFlow | null {
  const [first = "", ...lines] = diagram
    .replaceAll("`", "")
    .split("\n")
    .filter((line) => line.trim() !== "");
  const forkIndex = lines.findIndex((line) => line.includes("┴"));
  if (forkIndex === -1) return null;
  const middle = lines[forkIndex]?.indexOf("┴") ?? 0;

  const branches: string[][] = [[], []];
  // Dòng chỉ có nét vẽ ở nhánh nào thì bước kế của nhánh đó bắt đầu.
  const isNewStep = [true, true];
  for (const line of lines.slice(forkIndex + 1)) {
    // Hai nhánh cách nhau ít nhất hai dấu cách. Một câu dài ở nhánh trái có thể
    // lấn quá giữa sơ đồ, nên nhánh tính theo chỗ câu bắt đầu.
    for (const match of line.matchAll(/\S+(?: \S+)*/g)) {
      const side = match.index < middle ? 0 : 1;
      const branch = branches[side] ?? [];
      const text = match[0].replace(boxCharacters, "").trim();
      if (text === "") {
        isNewStep[side] = true;
      } else if (isNewStep[side]) {
        branch.push(text);
        isNewStep[side] = false;
      } else {
        branch.push(`${branch.pop()} ${text}`);
      }
    }
  }
  return {
    steps: first.split(/─+>/).map((step) => step.trim()),
    branches,
  };
}
