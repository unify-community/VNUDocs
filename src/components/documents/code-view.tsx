"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { getExtension } from "@/lib/download-name";
import { highlightLines, toPlainLines } from "./highlight";
import type { TextViewProps } from "./viewer-parts";

/** Trình duyệt bỏ qua các khối ngoài màn hình nên tệp dài vẫn cuộn mượt. */
const LINES_PER_BLOCK = 60;

function toBlocks(lines: readonly string[]) {
  const blocks = [];
  for (let start = 0; start < lines.length; start += LINES_PER_BLOCK) {
    const part = lines.slice(start, start + LINES_PER_BLOCK);
    blocks.push({
      start,
      count: part.length,
      html: part
        .map((line) => `<span class="code-line">${line}\n</span>`)
        .join(""),
    });
  }
  return blocks;
}

export default function CodeView({ text, fileName }: TextViewProps) {
  // Hiện chữ ngay, màu đến sau khi tải xong ngôn ngữ.
  const [lines, setLines] = useState(() => toPlainLines(text));
  useEffect(() => {
    let isActive = true;
    highlightLines(text, getExtension(fileName)).then(
      (highlighted) => {
        if (isActive) setLines(highlighted);
      },
      // Không tô được màu thì vẫn đọc được code.
      () => undefined,
    );
    return () => {
      isActive = false;
    };
  }, [text, fileName]);

  return (
    <div className="code-view" data-wide={lines.length > 999 || undefined}>
      {toBlocks(lines).map(({ start, count, html }) => (
        <pre
          key={start}
          className="code-block"
          style={
            {
              counterReset: `code-line ${start}`,
              "--lines": count,
            } as CSSProperties
          }
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ))}
    </div>
  );
}
