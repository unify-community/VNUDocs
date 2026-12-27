import type { LanguageFn } from "highlight.js";
import highlighter from "highlight.js/lib/core";
import { escapeHtml, splitHighlightedLines } from "@/lib/document-text";

type LanguageModule = Promise<{ default: LanguageFn }>;

/** Dài hơn mức này thì tô màu làm trang khựng lại, chỉ hiện chữ thường. */
const MAX_HIGHLIGHT_LENGTH = 200_000;

const c = () => import("highlight.js/lib/languages/c");
const cpp = () => import("highlight.js/lib/languages/cpp");
const javascript = () => import("highlight.js/lib/languages/javascript");
const typescript = () => import("highlight.js/lib/languages/typescript");
const assembly = () => import("highlight.js/lib/languages/x86asm");
const json = () => import("highlight.js/lib/languages/json");

/** Theo đuôi tệp /upload nhận. Mỗi ngôn ngữ chỉ tải khi cần. */
const languages: Record<string, () => LanguageModule> = {
  ".asm": assembly,
  ".c": c,
  ".cc": cpp,
  ".cpp": cpp,
  ".cs": () => import("highlight.js/lib/languages/csharp"),
  ".css": () => import("highlight.js/lib/languages/css"),
  ".go": () => import("highlight.js/lib/languages/go"),
  ".h": cpp,
  ".hpp": cpp,
  ".html": () => import("highlight.js/lib/languages/xml"),
  ".ino": cpp,
  ".ipynb": json,
  ".java": () => import("highlight.js/lib/languages/java"),
  ".js": javascript,
  ".json": json,
  ".jsx": javascript,
  ".kt": () => import("highlight.js/lib/languages/kotlin"),
  ".m": () => import("highlight.js/lib/languages/matlab"),
  ".php": () => import("highlight.js/lib/languages/php"),
  ".py": () => import("highlight.js/lib/languages/python"),
  ".r": () => import("highlight.js/lib/languages/r"),
  ".rb": () => import("highlight.js/lib/languages/ruby"),
  ".rs": () => import("highlight.js/lib/languages/rust"),
  ".s": assembly,
  ".sh": () => import("highlight.js/lib/languages/bash"),
  ".sql": () => import("highlight.js/lib/languages/sql"),
  ".swift": () => import("highlight.js/lib/languages/swift"),
  ".ts": typescript,
  ".tsx": typescript,
  ".v": () => import("highlight.js/lib/languages/verilog"),
  ".vhd": () => import("highlight.js/lib/languages/vhdl"),
};

export const toPlainLines = (text: string) => escapeHtml(text).split("\n");

/** HTML của từng dòng. Chữ trong tệp đã được thoát ký tự nên không chèn được thẻ. */
export async function highlightLines(
  text: string,
  extension: string,
): Promise<string[]> {
  const load = languages[extension];
  if (load === undefined || text.length > MAX_HIGHLIGHT_LENGTH) {
    return toPlainLines(text);
  }
  if (highlighter.getLanguage(extension) === undefined) {
    highlighter.registerLanguage(extension, (await load()).default);
  }
  const { value } = highlighter.highlight(text, {
    language: extension,
    ignoreIllegals: true,
  });
  return splitHighlightedLines(value);
}
