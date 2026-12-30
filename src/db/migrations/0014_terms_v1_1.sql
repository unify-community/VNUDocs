INSERT INTO "consent_versions" ("doc_type", "version", "purpose") VALUES
	('terms', 'v1.1', 'account'),
	('privacy', 'v1.1', 'personal data'),
	('upload_commitment', 'v1.1', 'upload')
ON CONFLICT DO NOTHING;
