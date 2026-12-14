import { auth } from "@/auth";
import { buttonVariants } from "@/components/ui/button";
import { NavTitle } from "@/components/ui/nav-title";
import { formatAttendanceDate } from "@/lib/attendance-ui";
import { Role, UserStatus } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TeacherScannerView } from "./teacher-scanner-view";

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string }>;
}) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) redirect("/dashboard");

  const { sessionId } = await searchParams;
  if (!sessionId) redirect("/dashboard/admin/attendance");

  const [attendanceSession, activeTeachers] = await Promise.all([
    prisma.teacherAttendanceSession.findUnique({
      where: { id: sessionId },
      include: {
        records: {
          orderBy: { scannedAt: "desc" },
          include: {
            teacher: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                teacherCode: true,
              },
            },
          },
        },
      },
    }),
    prisma.teacher.findMany({
      where: { user: { status: UserStatus.ACTIVE } },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        teacherCode: true,
      },
    }),
  ]);

  if (!attendanceSession) redirect("/dashboard/admin/attendance");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <NavTitle
          h1="Teacher attendance session"
          h2={`${formatAttendanceDate(attendanceSession.date)} · ${attendanceSession.slot.toLowerCase()}`}
        />
        <Link
          href="/dashboard/admin/attendance"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to attendance
        </Link>
      </div>

      <TeacherScannerView
        sessionId={attendanceSession.id}
        isClosed={attendanceSession.isClosed}
        initialRecords={attendanceSession.records.map((record) => ({
          id: record.id,
          teacherId: record.teacher.id,
          firstName: record.teacher.firstName,
          lastName: record.teacher.lastName,
          teacherCode: record.teacher.teacherCode,
          status: record.status,
          scannedAt: record.scannedAt.toISOString(),
          leftAt: record.leftAt ? record.leftAt.toISOString() : null,
        }))}
        activeTeachers={activeTeachers}
      />
    </div>
  );
}
