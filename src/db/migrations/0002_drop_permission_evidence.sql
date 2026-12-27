DO $$
BEGIN
  LOCK TABLE documents IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM documents WHERE permission_evidence_key IS NOT NULL
    OR permission_note IS NOT NULL OR evidence_size_bytes IS NOT NULL OR evidence_format IS NOT NULL) THEN
    RAISE EXCEPTION 'Archive and reconcile existing permission evidence before applying migration 0002';
  END IF;
END $$;--> statement-breakpoint
ALTER TABLE "documents" DROP CONSTRAINT "documents_permission_evidence_key_unique";--> statement-breakpoint
ALTER TABLE "categories" DROP COLUMN "requires_evidence";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "permission_evidence_key";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "permission_note";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "evidence_size_bytes";--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "evidence_format";
