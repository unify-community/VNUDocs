CREATE TABLE "avatar_uploads" (
	"token" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"confirmed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "avatar_bytes" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "avatar_uploads_created_at_index" ON "avatar_uploads" USING btree ("created_at");