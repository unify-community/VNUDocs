"use client";

import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import type { TextViewProps } from "./viewer-parts";

const isExternal = (href: string | undefined) =>
  /^(https?:|mailto:)/i.test(href ?? "");

/** Nội dung do người dùng gửi, nên không chuyển uy tín của VNUDocs sang trang đích. */
function OuterLink({
  href,
  children,
}: Pick<React.ComponentProps<"a">, "href" | "children">) {
  // Liên kết tương đối trỏ tới tệp không có ở đây, chỉ giữ lại chữ.
  if (!isExternal(href)) return children;
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      type="inherit"
      hasUnderline
    >
      {children}
    </Link>
  );
}

const components: Components = {
  // Trang đã có tiêu đề cấp 1 và 2 nên tiêu đề trong tệp bắt đầu từ cấp 3.
  h1: ({ children }) => <Heading level={3}>{children}</Heading>,
  h2: ({ children }) => <Heading level={4}>{children}</Heading>,
  h3: ({ children }) => <Heading level={5}>{children}</Heading>,
  h4: ({ children }) => <Heading level={6}>{children}</Heading>,
  h5: ({ children }) => <Heading level={6}>{children}</Heading>,
  h6: ({ children }) => <Heading level={6}>{children}</Heading>,
  a: ({ href, children }) => <OuterLink href={href}>{children}</OuterLink>,
  // Ảnh ở máy chủ khác sẽ lộ địa chỉ mạng của người đọc, nên chỉ để liên kết.
  img: ({ src, alt }) => (
    <OuterLink href={typeof src === "string" ? src : undefined}>
      {alt ? `Ảnh: ${alt}` : "Ảnh trong tài liệu"}
    </OuterLink>
  ),
  pre: ({ children }) => (
    <pre tabIndex={0} aria-label="Khối code" className="markdown-scroll">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div
      role="region"
      aria-label="Bảng, cuộn ngang để xem hết"
      tabIndex={0}
      className="markdown-scroll"
    >
      <table>{children}</table>
    </div>
  ),
};

/** Không bật HTML trong Markdown, nên tệp không chèn được thẻ lạ. */
export default function MarkdownView({ text }: TextViewProps) {
  return (
    <div className="markdown-view">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </Markdown>
    </div>
  );
}
