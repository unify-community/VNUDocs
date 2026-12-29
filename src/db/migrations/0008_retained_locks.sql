CREATE TABLE "retained_locks" (
	"email_hash" text PRIMARY KEY NOT NULL,
	"lock" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
