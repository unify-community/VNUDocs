import { notFound } from "next/navigation";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import {
  createShareImage,
  shareImageSize,
} from "@/components/share/share-image";
import { getCourseBySlug } from "@/lib/data";
import { getDocumentIllustration } from "@/lib/document-illustration";

export const alt = "Tên môn học trên VNUDocs";
export const size = shareImageSize;
export const contentType = "image/png";

export default async function CourseShareImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const course = await getCourseBySlug((await params).slug);
  if (course === null) notFound();
  return createShareImage({
    title: course.name,
    label: course.code,
    detail: "Đề thi, slide, lab và ghi chú.",
    illustration: (
      <DocumentIllustration
        name={getDocumentIllustration(course.name, "note")}
      />
    ),
  });
}
