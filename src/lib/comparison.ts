import type { DocumentView } from "./data";
export type Candidate = Pick<
  DocumentView,
  | "id"
  | "courseSlug"
  | "title"
  | "studyTerm"
  | "type"
  | "status"
  | "format"
  | "uploadedAt"
>;

// Older imports only recorded the academic year. Never infer a semester from the title.
export function comparisonTerm(value: string | null) {
  const text = value?.trim() ?? "";
  const match = /^(?:Kỳ (\d+),\s*)?(\d{4})\s*[-–]\s*(\d{4})$/iu.exec(text);
  if (!match || Number(match[3]) !== Number(match[2]) + 1)
    return { text, year: null, yearOnly: false };
  const year = `${match[2]}-${match[3]}`;
  return {
    text: match[1] ? `Kỳ ${match[1]}, ${year}` : year,
    year,
    yearOnly: !match[1],
  };
}

export function comparisonTermLabel(value: string | null) {
  const { text, yearOnly } = comparisonTerm(value);
  return yearOnly ? `${text} · Chưa rõ học kỳ` : text || "Chưa ghi kỳ";
}

export function matchingDocuments(
  source: Candidate,
  rows: Candidate[],
  sameTerm: boolean,
) {
  const candidates = rows.filter(
    (row) =>
      row.id !== source.id &&
      row.courseSlug === source.courseSlug &&
      row.type === source.type &&
      (row.status === "published" || row.status === "pending"),
  );
  const term = comparisonTerm(source.studyTerm);
  if (!sameTerm || !term.text) return candidates;

  const exact: Candidate[] = [];
  const uncertain: Candidate[] = [];
  for (const row of candidates) {
    const other = comparisonTerm(row.studyTerm);
    if (
      term.year &&
      term.year === other.year &&
      (term.yearOnly || other.yearOnly)
    )
      uncertain.push(row);
    else if (term.text === other.text) exact.push(row);
  }
  return exact.concat(uncertain);
}
