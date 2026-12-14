/*
  Warnings:

  - You are about to drop the column `teacher_code` on the `teachers` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX IF EXISTS "teachers_teacher_code_key";

-- AlterTable
ALTER TABLE "teachers" DROP COLUMN IF EXISTS "teacher_code";
