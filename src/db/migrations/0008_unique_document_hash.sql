CREATE UNIQUE INDEX documents_active_hash_unique ON documents (file_hash)
WHERE file_hash IS NOT NULL AND status IN ('pending', 'published', 'hidden', 'removed');
