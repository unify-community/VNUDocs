-- Sync verified missing courses and promote identical cross-school courses to SHARED.
-- Keeps MAT1092 (HUS vs IS) and HIS1056 (UL) local due to differing course titles.
CREATE TEMP TABLE sync_missing_courses(
  slug text,
  code text,
  school text,
  credits integer,
  name text
) ON COMMIT DROP;
INSERT INTO sync_missing_courses VALUES
('ued-eam2052','EAM2052','UED',2,'Nhập môn đo lường và đánh giá trong giáo dục'),
('ued-mat1091','MAT1091','UED',3,'Giải tích 1'),
('hus-phy3163','PHY3163','HUS',3,'Phương pháp toán cho Vật lý 2'),
('hus-phy3608','PHY3608','HUS',4,'Cơ học thống kê'),
('ussh-psy2034','PSY2034','USSH',2,'Giải phẫu và sinh lý hệ thần kinh'),
('ussh-psy2031','PSY2031','USSH',3,'Tâm lý học quản lý'),
('ussh-aro3002','ARO3002','USSH',3,'Soạn thảo và ban hành văn bản quản lý'),
('ueb-bsa1053','BSA1053','UEB',3,'Nguyên lý thống kê kinh tế'),
('ueb-ine1051','INE1051','UEB',3,'Kinh tế vĩ mô'),
('ueb-ine2018','INE2018','UEB',3,'Phân tích chi phí và lợi ích');

INSERT INTO course_definitions(code, namespace, name)
SELECT code, 'local:' || school, name FROM sync_missing_courses
WHERE EXISTS(SELECT 1 FROM courses LIMIT 1)
ON CONFLICT (code, namespace) DO NOTHING;

INSERT INTO courses(slug, code, school, credits, namespace)
SELECT slug, code, school, credits, 'local:' || school FROM sync_missing_courses
WHERE EXISTS(SELECT 1 FROM courses LIMIT 1)
ON CONFLICT (school, code) DO NOTHING;
--> statement-breakpoint
CREATE TEMP TABLE sync_shared_courses(
  code text PRIMARY KEY,
  name text,
  schools text[]
) ON COMMIT DROP;
INSERT INTO sync_shared_courses VALUES
('BSA2002','Nguyên lý Marketing',ARRAY['UEB','ULIS']::text[]),
('BSA2004','Quản trị học',ARRAY['UEB','UL','ULIS']::text[]),
('BSA2006','Quản trị nguồn nhân lực',ARRAY['UEB','ULIS']::text[]),
('BSA3012','Nghiên cứu Marketing',ARRAY['IS','UEB']::text[]),
('CHE1057','Hóa học phân tích',ARRAY['HUS','UMP']::text[]),
('CHE1077','Hóa học vô cơ 1',ARRAY['HUS','UMP']::text[]),
('CHE1080','Hóa học đại cương',ARRAY['HUS','UMP']::text[]),
('CHE1081','Hóa học hữu cơ',ARRAY['HUS','UMP']::text[]),
('CHE1191','Thực tập Hóa học hữu cơ 1',ARRAY['HUS','UMP']::text[]),
('EVS1001','Môi trường và phát triển bền vững',ARRAY['UL','USSH']::text[]),
('FLF1108','Tiếng Anh B2',ARRAY['HSB','IS','UEB','UMP','USSH']::text[]),
('FLF1207','Tiếng Nga B1',ARRAY['HUS','UL']::text[]),
('FLF1307','Tiếng Pháp B1',ARRAY['HUS','UL']::text[]),
('FLF1407','Tiếng Trung Quốc B1',ARRAY['HUS','UL','USSH']::text[]),
('FLF1507','Tiếng Đức B1',ARRAY['HUS','UL']::text[]),
('FLF1607','Tiếng Nhật Bản B1',ARRAY['HUS','UL','VJU']::text[]),
('FLF1707','Tiếng Hàn Quốc B1',ARRAY['HUS','UL','USSH']::text[]),
('HIS1053','Lịch sử văn minh thế giới',ARRAY['ULIS','USSH']::text[]),
('HIS1056','Cơ sở văn hóa Việt Nam',ARRAY['HUS','SIS','ULIS','USSH']::text[]),
('HSB1035','Tiếng Anh B1',ARRAY['HSB','UMP']::text[]),
('HUS1011','Tin học cơ sở',ARRAY['HSB','HUS','UMP']::text[]),
('INE1014','Kinh tế học đại cương',ARRAY['UL','USSH']::text[]),
('INE1050','Kinh tế vi mô',ARRAY['IS','UEB']::text[]),
('INE1051','Kinh tế vĩ mô',ARRAY['IS','UEB']::text[]),
('INE2020','Kinh tế quốc tế',ARRAY['UEB','ULIS']::text[]),
('MAT1078','Thống kê cho khoa học xã hội',ARRAY['UL','USSH']::text[]),
('MAT1091','Giải tích 1',ARRAY['HUS','UED']::text[]),
('MAT1101','Xác suất thống kê',ARRAY['HUS','UMP']::text[]),
('PHI1100','Mỹ học đại cương',ARRAY['SIS','USSH']::text[]),
('PHI2025','Logic học và nghệ thuật phản biện',ARRAY['UL','USSH']::text[]),
('PSY1051','Tâm lý học đại cương',ARRAY['SIS','USSH']::text[]),
('PSY2038','Tâm lý học và đời sống',ARRAY['UL','USSH']::text[]),
('SOC1051','Xã hội học đại cương',ARRAY['SIS','USSH']::text[]),
('SOC2001','Xã hội học và các vấn đề xã hội đương đại',ARRAY['UL','USSH']::text[]),
('TOU2001','Nhập môn khoa học du lịch',ARRAY['ULIS','USSH']::text[]),
('TOU2003','Kinh tế du lịch',ARRAY['ULIS','USSH']::text[]),
('TOU2008','Quản trị kinh doanh khách sạn',ARRAY['ULIS','USSH']::text[]),
('TOU3013','Hướng dẫn du lịch',ARRAY['ULIS','USSH']::text[]),
('TOU3017','Giao tiếp và lễ tân ngoại giao',ARRAY['ULIS','USSH']::text[]);

INSERT INTO course_definitions(code, namespace, name)
SELECT code, 'SHARED', name FROM sync_shared_courses
WHERE EXISTS(SELECT 1 FROM courses c WHERE c.code = sync_shared_courses.code)
ON CONFLICT (code, namespace) DO UPDATE SET name = EXCLUDED.name;

UPDATE courses c
SET namespace = 'SHARED'
FROM sync_shared_courses s
WHERE c.code = s.code
  AND c.school = ANY(s.schools)
  AND c.namespace LIKE 'local:%';

DELETE FROM course_definitions d
USING sync_shared_courses s
WHERE d.code = s.code
  AND d.namespace LIKE 'local:%'
  AND NOT EXISTS (
    SELECT 1 FROM courses c
    WHERE c.code = d.code AND c.namespace = d.namespace
  );
