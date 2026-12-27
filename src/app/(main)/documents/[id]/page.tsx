import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { DocumentActions } from "@/components/documents/document-actions";
import { DocumentInfo } from "@/components/documents/document-info";
import { DocumentViewer } from "@/components/documents/document-viewer";
import { RelatedDocuments } from "@/components/documents/related-documents";
import { ReportButton } from "@/components/documents/report-button";
import {
  getDocumentById,
  getDocuments,
  getRelatedDocuments,
  getUploader,
  isSampleData,
} from "@/lib/data";
import { getDocumentFile } from "@/lib/document-file";
import { stripSamplePrefix } from "@/lib/format";
import { documentTypeLabels } from "@/lib/labels";
import { createPageMetadata, toDocumentPath } from "@/lib/site";

const RELATED_LIMIT = 4;

// Id lạ được dựng xong mới trả về, nên trang 404 có đúng mã 404.
export const ensureStatic = "navigation";
// Trang tĩnh hoàn toàn, không cần khung chờ riêng cho params.
export const instant = false;

export async function generateStaticParams() {
  return (await getDocuments()).map(({ id }) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/documents/[id]">): Promise<Metadata> {
  const document = await getDocumentById((await params).id);
  if (document === null) return { title: "Không tìm thấy trang" };
  const { id, title, type, course } = document;
  const name = stripSamplePrefix(title);
  return createPageMetadata({
    title: `${name}, ${course.name}`,
    description: `${documentTypeLabels[type]} môn ${course.name} (${course.code}): ${name}. Xem và tải xuống không cần đăng nhập.`,
    path: toDocumentPath(id),
  });
}

export default async function DocumentPage({
  params,
}: PageProps<"/documents/[id]">) {
  const document = await getDocumentById((await params).id);
  if (document === null) notFound();
  const [uploader, related] = await Promise.all([
    getUploader(document),
    getRelatedDocuments(document.id, RELATED_LIMIT),
  ]);
  const { id, title, format, pageCount, course } = document;
  // Chỉ gửi xuống trình duyệt phần các component phía client cần.
  const { sizeBytes, uploaderId, upvotes, downvotes } = document;

  return (
    <div className="document-page">
      <div className="home-container">
        <Link
          href={`/courses/${course.slug}`}
          type="inherit"
          color="inherit"
          hasUnderline
          className="course-back"
        >
          {course.name}
        </Link>
        <Heading level={1} type="display-2" className="document-name">
          {stripSamplePrefix(title)}
        </Heading>
        <div className="document-layout">
          <DocumentActions
            document={{
              id,
              title,
              format,
              pageCount,
              sizeBytes,
              uploaderId,
              upvotes,
              downvotes,
            }}
          />
          <DocumentViewer
            document={{ id, title, format }}
            file={getDocumentFile({ id, format })}
          />
          <div className="document-side">
            <DocumentInfo document={document} uploader={uploader} />
            <ReportButton documentId={id} />
          </div>
        </div>
        {related.length > 0 ? (
          <RelatedDocuments
            documents={related}
            courseSlug={course.slug}
            isSample={isSampleData}
          />
        ) : (
          isSampleData && (
            <Text as="p" display="block" color="secondary" className="mt-10">
              Dữ liệu mẫu
            </Text>
          )
        )}
      </div>
    </div>
  );
}
