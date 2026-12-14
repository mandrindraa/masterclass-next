ALTER TABLE "teachers"
ADD COLUMN "teacher_code" TEXT;

UPDATE "teachers"
SET "teacher_code" = 'TCH-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT || '-' || UPPER(SUBSTRING(MD5("id") FROM 1 FOR 10));

ALTER TABLE "teachers"
ALTER COLUMN "teacher_code" SET NOT NULL;

CREATE UNIQUE INDEX "teachers_teacher_code_key" ON "teachers"("teacher_code");

ALTER TABLE "attendance_records"
ADD COLUMN "left_at" TIMESTAMP(3),
ADD COLUMN "left_recorded_by" TEXT;

ALTER TABLE "attendance_records"
ADD CONSTRAINT "attendance_records_left_recorded_by_fkey"
FOREIGN KEY ("left_recorded_by") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "teacher_attendance_sessions" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "slot" "AttendanceSlot" NOT NULL,
    "recorded_by" TEXT NOT NULL,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teacher_attendance_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "teacher_attendance_records" (
    "id" TEXT NOT NULL,
    "attendance_session_id" TEXT NOT NULL,
    "teacher_id" TEXT NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "scanned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "left_at" TIMESTAMP(3),

    CONSTRAINT "teacher_attendance_records_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "teacher_attendance_sessions_date_slot_key"
ON "teacher_attendance_sessions"("date", "slot");

CREATE UNIQUE INDEX "teacher_attendance_records_attendance_session_id_teacher_id_key"
ON "teacher_attendance_records"("attendance_session_id", "teacher_id");

ALTER TABLE "teacher_attendance_sessions"
ADD CONSTRAINT "teacher_attendance_sessions_recorded_by_fkey"
FOREIGN KEY ("recorded_by") REFERENCES "users"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "teacher_attendance_records"
ADD CONSTRAINT "teacher_attendance_records_attendance_session_id_fkey"
FOREIGN KEY ("attendance_session_id") REFERENCES "teacher_attendance_sessions"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "teacher_attendance_records"
ADD CONSTRAINT "teacher_attendance_records_teacher_id_fkey"
FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
