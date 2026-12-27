import { Fragment } from "react";
import { BinaryTree } from "@/components/illustrations/binary-tree";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import type { DocumentView } from "@/lib/data";
import { getDocumentIllustration } from "@/lib/document-illustration";
import { stripSamplePrefix } from "@/lib/format";

export interface ViewerPageProps {
  document: Pick<DocumentView, "title" | "type" | "format"> & {
    courseName: string;
  };
  /** Bắt đầu từ 1. Định dạng không chia trang luôn là 1. */
  page: number;
}

/** Bề rộng từng dòng (%) của phần chữ giả, đổi điểm bắt đầu theo trang. */
const lineWidths = [96, 88, 62, 92, 97, 84, 90, 48, 94, 78, 86, 55];

function Lines({ count, from }: { count: number; from: number }) {
  return Array.from({ length: count }, (_, index) => (
    <span
      key={index}
      className="sample-line"
      style={{ width: `${lineWidths[(from + index) % lineWidths.length]}%` }}
    />
  ));
}

function PdfPage({ document, page }: ViewerPageProps) {
  if (page > 1) {
    return (
      <>
        <span className="sample-heading" />
        <Lines count={7} from={page * 5} />
        <span className="sample-figure" />
        <Lines count={6} from={page * 7} />
      </>
    );
  }
  const illustration = getDocumentIllustration(
    document.courseName,
    document.type,
  );
  return (
    <>
      <p className="sample-title">{stripSamplePrefix(document.title)}</p>
      <Lines count={3} from={0} />
      {illustration === "tree" ? (
        <>
          <BinaryTree className="sample-picture" />
          <p className="sample-note">Cây cân bằng: tìm kiếm mất O(log n)</p>
        </>
      ) : (
        <DocumentIllustration name={illustration} className="sample-picture" />
      )}
      <Lines count={5} from={3} />
    </>
  );
}

function MarkdownPage({ document }: ViewerPageProps) {
  return (
    <>
      <p className="sample-title">{stripSamplePrefix(document.title)}</p>
      <Lines count={3} from={0} />
      {[4, 8, 2].map((from) => (
        <Fragment key={from}>
          <span className="sample-heading" />
          {[0, 1, 2].map((item) => (
            <span key={item} className="sample-bullet">
              <Lines count={1} from={from + item} />
            </span>
          ))}
        </Fragment>
      ))}
      <Lines count={2} from={6} />
    </>
  );
}

/** Thụt đầu dòng (em), bề rộng (%) và vai trò của từng dòng mã. */
const codeLines: readonly [
  indent: number,
  width: number,
  tone?: "keyword" | "comment",
][] = [
  [0, 46, "comment"],
  [0, 38, "keyword"],
  [0, 0],
  [0, 52, "keyword"],
  [2, 40],
  [2, 58],
  [2, 34, "keyword"],
  [4, 50],
  [2, 26, "keyword"],
  [4, 46],
  [2, 30, "keyword"],
  [0, 0],
  [0, 40, "comment"],
  [0, 56, "keyword"],
  [2, 48],
  [2, 28, "keyword"],
];

function CodePage() {
  return codeLines.map(([indent, width, tone], index) => (
    <span key={index} className="sample-code">
      <span className="sample-number">{index + 1}</span>
      <span
        className={`sample-line ${tone ? `sample-${tone}` : ""}`}
        style={{ marginLeft: `${indent}em`, width: `${width}%` }}
      />
    </span>
  ));
}

const pages = { pdf: PdfPage, markdown: MarkdownPage, code: CodePage };

/**
 * Một trang vẽ sẵn, dùng tới khi có tệp thật. Thay riêng component này bằng
 * PDF.js hoặc trình dựng Markdown, khung xem bên ngoài giữ nguyên.
 */
export function SamplePage({ document, page }: ViewerPageProps) {
  const Page = pages[document.format];
  return (
    <div
      role="img"
      aria-label={`Trang mẫu số ${page}, chưa có nội dung thật`}
      className="sample-page"
    >
      <span className="sample-label">Trang mẫu</span>
      <Page document={document} page={page} />
    </div>
  );
}
