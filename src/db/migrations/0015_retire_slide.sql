INSERT INTO categories (type, label)
SELECT 'note', 'Ghi chú / Tóm tắt' WHERE EXISTS (SELECT 1 FROM documents WHERE type = 'slide')
ON CONFLICT DO NOTHING;
--> statement-breakpoint
UPDATE documents SET type = 'note' WHERE type = 'slide';
--> statement-breakpoint
DELETE FROM categories WHERE type = 'slide';
