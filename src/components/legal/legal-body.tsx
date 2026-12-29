import type { ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { getSectionId, isPlaceholder, parseFlow } from "@/lib/legal-text";

const toText = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  return Array.isArray(node) ? node.map(toText).join("") : "";
};

/** Chỗ người vận hành chưa điền được tô nổi để không bị đọc lướt qua. */
export const LegalValue = ({ children }: { children: string }) =>
  isPlaceholder(children) ? (
    <mark className="legal-blank">{children}</mark>
  ) : (
    children
  );

function FlowSteps({ steps }: { steps: readonly string[] }) {
  return (
    <ol className="legal-flow-steps">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}

/** Sơ đồ vẽ bằng ký tự thành các bước xếp dọc, chữ giữ nguyên theo văn bản. */
function LegalDiagram({ text }: { text: string }) {
  const flow = parseFlow(text);
  if (flow === null) {
    return (
      <pre tabIndex={0} aria-label="Sơ đồ quy trình" className="legal-scroll">
        {text}
      </pre>
    );
  }
  return (
    <div role="group" aria-label="Sơ đồ quy trình" className="legal-flow">
      <FlowSteps steps={flow.steps} />
      <div className="legal-flow-branches">
        {flow.branches.map((steps) => (
          <FlowSteps key={steps[0]} steps={steps} />
        ))}
      </div>
    </div>
  );
}

const components: Components = {
  h2: ({ children }) => (
    <Heading level={2} id={getSectionId(toText(children))}>
      {children}
    </Heading>
  ),
  h3: ({ children }) => (
    <Heading level={3} id={getSectionId(toText(children))}>
      {children}
    </Heading>
  ),
  a: ({ href = "", children }) => (
    <Link href={href} type="inherit" hasUnderline>
      {children}
    </Link>
  ),
  code: ({ children }) => {
    const text = toText(children);
    return isPlaceholder(text) ? (
      <LegalValue>{text}</LegalValue>
    ) : (
      <code>{text}</code>
    );
  },
  pre: ({ node }) => {
    const code = node?.children[0];
    const text = code?.type === "element" ? code.children[0] : undefined;
    return <LegalDiagram text={text?.type === "text" ? text.value : ""} />;
  },
  // Bảng rộng cuộn trong khung của nó, bàn phím cũng cuộn được.
  table: ({ children }) => (
    <div
      role="region"
      aria-label="Bảng, cuộn ngang để xem hết"
      tabIndex={0}
      className="legal-scroll"
    >
      <table>{children}</table>
    </div>
  ),
};

interface MarkdownNode {
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: MarkdownNode[];
}

const getNodeText = ({ value, children = [] }: MarkdownNode): string =>
  value ?? children.map(getNodeText).join("");

const findAll = (node: MarkdownNode, tagName: string): MarkdownNode[] => [
  ...(node.tagName === tagName ? [node] : []),
  ...(node.children ?? []).flatMap((child) => findAll(child, tagName)),
];

/** Ghi tên cột vào từng ô, để điện thoại xếp mỗi hàng thành một khối dọc. */
const labelTableCells = () => (tree: MarkdownNode) => {
  for (const table of findAll(tree, "table")) {
    const labels = findAll(table, "th").map(getNodeText);
    for (const row of findAll(table, "tr")) {
      findAll(row, "td").forEach((cell, index) => {
        cell.properties = { ...cell.properties, dataLabel: labels[index] };
      });
    }
  }
};

/** Không bật HTML trong Markdown, nên văn bản không chèn được thẻ lạ. */
export function LegalBody({ children }: { children: string }) {
  return (
    <div className="legal-body">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[labelTableCells]}
        components={components}
      >
        {children}
      </Markdown>
    </div>
  );
}
