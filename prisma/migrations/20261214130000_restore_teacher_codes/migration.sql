ALTER TABLE "teachers" ADD COLUMN IF NOT EXISTS "teacher_code" TEXT;

UPDATE "teachers"
SET "teacher_code" = 'TCH-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT || '-' || UPPER(SUBSTRING(MD5("id") FROM 1 FOR 10))
WHERE "teacher_code" IS NULL;

ALTER TABLE "teachers" ALTER COLUMN "teacher_code" SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'teachers' AND indexname = 'teachers_teacher_code_key') THEN
        CREATE UNIQUE INDEX "teachers_teacher_code_key" ON "teachers"("teacher_code");
    END IF;
END
$$;
