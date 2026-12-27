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

/** Không bật HTML trong Markdown, nên văn bản không chèn được thẻ lạ. */
export function LegalBody({ children }: { children: string }) {
  return (
    <div className="legal-body">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </Markdown>
    </div>
  );
}
