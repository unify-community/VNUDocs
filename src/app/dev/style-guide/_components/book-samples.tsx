import { VStack } from "@astryxdesign/core/VStack";
import { BookCover } from "@/components/courses/book-cover";
import { BookPile } from "@/components/courses/book-pile";
import { getBookSpine } from "@/lib/book-spine";
import { getCourses } from "@/lib/data/sample";
import type { Course } from "@/lib/types";

const LONGEST_NAME_SLUG = "vnu1001";

/** Mỗi màu bìa một môn, cộng môn có tên dài nhất. */
function pickSamples(courses: Course[]): Course[] {
  const byTone = new Map(
    courses.map((course) => [
      getBookSpine(course.slug, course.name).tone,
      course,
    ]),
  );
  const longest = courses.filter(({ slug }) => slug === LONGEST_NAME_SLUG);
  return [...new Set([...longest, ...byTone.values()])];
}

export async function BookSamples() {
  const samples = pickSamples(await getCourses());
  return (
    <VStack gap={8}>
      <ul className="book-covers">
        {samples.map((course, index) => (
          <li key={course.slug}>
            <BookCover course={course} documentCount={index} />
          </li>
        ))}
      </ul>
      <BookCover course={samples[0]} documentCount={5} size="large" />
      <BookPile courses={samples} />
    </VStack>
  );
}
