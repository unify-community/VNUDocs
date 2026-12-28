CREATE TABLE "course_definitions" (
	"code" text NOT NULL,
	"namespace" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "course_definitions_code_namespace_pk" PRIMARY KEY("code","namespace")
);
--> statement-breakpoint
LOCK TABLE courses IN ACCESS EXCLUSIVE MODE;
ALTER TABLE courses ADD COLUMN namespace text;
UPDATE courses SET namespace='local:' || school;
CREATE TEMP TABLE reviewed_courses(code text PRIMARY KEY, name text, scope text, credits integer, schools text[]) ON COMMIT DROP;
INSERT INTO reviewed_courses VALUES
('PHI1006','Triết học Mác – Lênin','VNU_COMMON',3,ARRAY['HSB','HUS','SIS','UEB','UED','UET','UL','ULIS','UMP','USSH']),
('PEC1008','Kinh tế chính trị Mác – Lênin','VNU_COMMON',2,ARRAY['HSB','HUS','SIS','UEB','UED','UET','UL','ULIS','UMP','USSH']),
('PHI1002','Chủ nghĩa xã hội khoa học','VNU_COMMON',2,ARRAY['HSB','HUS','IS','SIS','UEB','UED','UET','UL','ULIS','UMP','USSH','VJU']),
('HIS1001','Lịch sử Đảng Cộng sản Việt Nam','VNU_COMMON',2,ARRAY['HSB','HUS','IS','SIS','UEB','UED','UET','UL','ULIS','UMP','USSH','VJU']),
('POL1001','Tư tưởng Hồ Chí Minh','VNU_COMMON',2,ARRAY['HSB','HUS','IS','SIS','UEB','UED','UET','UL','ULIS','UMP','USSH','VJU']),
('VNU1001','Nhập môn công nghệ số và ứng dụng trí tuệ nhân tạo','VNU_COMMON',3,ARRAY['UEB','UET','UL','ULIS','USSH','VJU']),
('FLF1107','Tiếng Anh B1','SHARED',5,ARRAY['HSB','HUS','SIS','UEB','UET','UL','UMP','USSH','VJU']),
('THL1057','Nhà nước và pháp luật đại cương','SHARED',2,ARRAY['HSB','HUS','SIS','UEB','UED','UET','ULIS','UMP','USSH','VJU']);

-- Match reviewed offerings only. Preserve edited or unrecognised titles locally.
UPDATE courses c SET namespace=r.scope FROM reviewed_courses r
WHERE c.code=r.code AND c.school=ANY(r.schools)
AND regexp_replace(vnu_fold(c.name),'[^a-z0-9]','','g')=regexp_replace(vnu_fold(r.name),'[^a-z0-9]','','g');

INSERT INTO course_definitions SELECT code,namespace,name FROM courses WHERE namespace LIKE 'local:%';
INSERT INTO course_definitions SELECT code,scope,name FROM reviewed_courses;
INSERT INTO course_aliases(course_slug,alias)
SELECT c.slug,c.name FROM courses c JOIN course_definitions d USING(code,namespace)
WHERE c.name<>d.name ON CONFLICT DO NOTHING;
ALTER TABLE courses ALTER COLUMN namespace SET NOT NULL;
ALTER TABLE courses ADD CONSTRAINT course_namespace CHECK((namespace IN ('SHARED','VNU_COMMON') OR namespace='local:' || school) AND (school<>'VNU' OR namespace='VNU_COMMON'));
CREATE INDEX course_family ON courses(code,namespace);
CREATE INDEX definition_name_search ON course_definitions USING gin(vnu_fold(name) gin_trgm_ops);--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_code_namespace_course_definitions_code_namespace_fk" FOREIGN KEY ("code","namespace") REFERENCES "public"."course_definitions"("code","namespace") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "courses" DROP COLUMN "name";
--> statement-breakpoint
CREATE VIEW course_listing AS
SELECT c.slug,c.code,d.name,c.school,c.credits,
 CASE WHEN c.namespace LIKE 'local:%' THEN 'SCHOOL_SPECIFIC' ELSE c.namespace END AS scope
FROM courses c JOIN course_definitions d USING(code,namespace);
-- Only add the VNU upload origin to an existing catalog, not empty installations.
INSERT INTO schools(code,name) SELECT 'VNU','Tài liệu chung ĐHQGHN'
WHERE EXISTS(SELECT FROM courses WHERE namespace='VNU_COMMON');
INSERT INTO courses(slug,code,school,credits,namespace)
SELECT 'vnu-'||lower(r.code),r.code,'VNU',r.credits,r.scope FROM reviewed_courses r
WHERE r.scope='VNU_COMMON' AND EXISTS(SELECT FROM courses c WHERE c.code=r.code AND c.namespace=r.scope);
