import { notFound } from "next/navigation";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import {
  createShareImage,
  shareImageSize,
} from "@/components/share/share-image";
import { getDocumentById } from "@/lib/data";
import { getDocumentIllustration } from "@/lib/document-illustration";
import { stripSamplePrefix } from "@/lib/format";
import { documentTypeLabels } from "@/lib/labels";

export const alt = "Tên, loại và môn của tài liệu trên VNUDocs";
export const size = shareImageSize;
export const contentType = "image/png";

/** Không ghi tên người đăng. */
export default async function DocumentShareImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const document = await getDocumentById((await params).id);
  if (document === null) notFound();
  const { title, type, course } = document;
  return createShareImage({
    title: stripSamplePrefix(title),
    label: documentTypeLabels[type],
    detail: `${course.name} (${course.code})`,
    illustration: (
      <DocumentIllustration name={getDocumentIllustration(course.name, type)} />
    ),
  });
}
