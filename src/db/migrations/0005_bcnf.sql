CREATE TABLE "consent_versions" (
	"doc_type" text NOT NULL,
	"version" text NOT NULL,
	"purpose" text NOT NULL,
	CONSTRAINT "consent_versions_doc_type_version_pk" PRIMARY KEY("doc_type","version")
);
--> statement-breakpoint
CREATE TABLE "course_semesters" (
	"course_slug" text NOT NULL,
	"position" integer NOT NULL,
	"semester" text NOT NULL,
	CONSTRAINT "course_semesters_course_slug_position_pk" PRIMARY KEY("course_slug","position"),
	CONSTRAINT "course_semesters_course_slug_semester_unique" UNIQUE("course_slug","semester")
);
--> statement-breakpoint
CREATE TABLE "document_formats" (
	"format" text PRIMARY KEY NOT NULL,
	"mime" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "file_extensions" (
	"extension" text PRIMARY KEY NOT NULL,
	"format" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "takedown_evidence" (
	"takedown_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"evidence" text NOT NULL,
	CONSTRAINT "takedown_evidence_takedown_id_position_pk" PRIMARY KEY("takedown_id","position")
);
--> statement-breakpoint
-- Serialize the backfill with legacy writes. Conflicting mappings fail on
-- the new keys and roll back before any legacy column can be removed.
LOCK TABLE courses, documents, consent_logs, takedown_requests IN ACCESS EXCLUSIVE MODE;
--> statement-breakpoint
INSERT INTO document_formats(format,mime)
SELECT format,mime FROM documents
UNION VALUES ('pdf','application/pdf'), ('markdown','text/plain'), ('code','text/plain');
--> statement-breakpoint
INSERT INTO file_extensions(extension,format)
SELECT extension,format FROM documents
UNION SELECT unnest(ARRAY['asm','c','cc','cpp','cs','css','go','h','hpp','html','ino','ipynb','java','js','json','jsx','kt','m','php','py','r','rb','rs','s','sh','sql','swift','ts','tsx','v','vhd']), 'code'
UNION VALUES ('pdf','pdf'),('md','markdown'),('markdown','markdown');
--> statement-breakpoint
INSERT INTO consent_versions(doc_type,version,purpose)
SELECT doc_type,version,purpose FROM consent_logs
UNION VALUES ('terms','v1.0','account'),('privacy','v1.0','personal data'),('upload_commitment','v1.0','upload');
--> statement-breakpoint
INSERT INTO course_semesters(course_slug,position,semester)
SELECT slug, ord, item FROM courses CROSS JOIN LATERAL unnest(semesters) WITH ORDINALITY AS s(item,ord);
--> statement-breakpoint
INSERT INTO takedown_evidence(takedown_id,position,evidence)
SELECT id, ord, item FROM takedown_requests CROSS JOIN LATERAL unnest(evidence) WITH ORDINALITY AS e(item,ord);
--> statement-breakpoint
ALTER TABLE "course_semesters" ADD CONSTRAINT "course_semesters_course_slug_courses_slug_fk" FOREIGN KEY ("course_slug") REFERENCES "public"."courses"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_extensions" ADD CONSTRAINT "file_extensions_format_document_formats_format_fk" FOREIGN KEY ("format") REFERENCES "public"."document_formats"("format") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "takedown_evidence" ADD CONSTRAINT "takedown_evidence_takedown_id_takedown_requests_id_fk" FOREIGN KEY ("takedown_id") REFERENCES "public"."takedown_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_logs" ADD CONSTRAINT "consent_logs_version_fk" FOREIGN KEY ("doc_type","version") REFERENCES "public"."consent_versions"("doc_type","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_extension_file_extensions_extension_fk" FOREIGN KEY ("extension") REFERENCES "public"."file_extensions"("extension") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Check lossless reconstruction while the original columns are still available.
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM courses c WHERE c.semesters IS DISTINCT FROM ARRAY(
      SELECT semester FROM course_semesters WHERE course_slug=c.slug ORDER BY position)
  ) OR EXISTS (
    SELECT FROM takedown_requests t WHERE t.evidence IS DISTINCT FROM ARRAY(
      SELECT evidence FROM takedown_evidence WHERE takedown_id=t.id ORDER BY position)
  ) OR EXISTS (
    SELECT FROM documents d LEFT JOIN file_extensions f ON f.extension=d.extension
    LEFT JOIN document_formats m ON m.format=f.format
    WHERE (d.format,d.mime) IS DISTINCT FROM (f.format,m.mime)
  ) OR EXISTS (
    SELECT FROM consent_logs l LEFT JOIN consent_versions v USING(doc_type,version)
    WHERE l.purpose IS DISTINCT FROM v.purpose
  ) THEN
    RAISE EXCEPTION 'BCNF migration failed lossless reconstruction check';
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "consent_logs" DROP COLUMN "purpose";--> statement-breakpoint
ALTER TABLE "courses" DROP COLUMN "semesters";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "format";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "mime";--> statement-breakpoint
ALTER TABLE "takedown_requests" DROP COLUMN "evidence";
