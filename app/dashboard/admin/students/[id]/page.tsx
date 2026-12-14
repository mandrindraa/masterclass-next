import { auth } from "@/auth";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
    ArrowLeft,
    CalendarDays,
    GraduationCap,
    Mail,
    UserRound,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EditStudentDialog } from "./edit-student-dialog";
import { RecordDepartureButton } from "./record-departure-button";

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) redirect("/dashboard");

  const { id } = await params;
  const [student, classes, academicYears] = await Promise.all([
    prisma.student.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, status: true, createdAt: true } },
        class: true,
        academicYear: true,
        grades: {
          include: {
            period: true,
            teacherClassSubject: { include: { subject: true } },
          },
          orderBy: { gradedAt: "desc" },
          take: 12,
        },
        attendanceRecords: {
          include: {
            attendanceSession: { include: { period: true, class: true } },
          },
          orderBy: { scannedAt: "desc" },
          take: 12,
        },
      },
    }),
    prisma.class.findMany({
      orderBy: [{ academicYearId: "asc" }, { name: "asc" }],
    }),
    prisma.academicYear.findMany({ orderBy: { startDate: "desc" } }),
  ]);

  if (!student) notFound();

  const present = student.attendanceRecords.filter(
    (record) => record.status === "PRESENT",
  ).length;
  const absent = student.attendanceRecords.filter(
    (record) => record.status === "ABSENT",
  ).length;
  const late = student.attendanceRecords.filter(
    (record) => record.status === "LATE",
  ).length;
  const attendanceTotal = present + absent + late;
  const attendanceRate = attendanceTotal
    ? Math.round(((present + late) / attendanceTotal) * 100)
    : null;
  const activeCheckIn = student.attendanceRecords.find(
    (record) => record.leftAt === null,
  );
  const latestDeparture = student.attendanceRecords[0]?.leftAt ?? null;

  const gradeAverage = student.grades.length
    ? student.grades.reduce((sum, grade) => sum + Number(grade.score), 0) /
      student.grades.length
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">
            {student.firstName} {student.lastName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Student profile · {student.studentCode}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/dashboard/admin/students"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to students
          </Link>
          <RecordDepartureButton
            studentId={student.id}
            leftAt={latestDeparture?.toISOString() ?? null}
            hasActiveRecord={Boolean(activeCheckIn)}
          />
          <EditStudentDialog
            student={{
              id: student.id,
              firstName: student.firstName,
              lastName: student.lastName,
              birthDate: student.birthDate?.toISOString().slice(0, 10) ?? null,
              gender: student.gender,
              classId: student.classId,
              academicYearId: student.academicYearId,
            }}
            classes={classes.map((schoolClass) => ({
              id: schoolClass.id,
              name: schoolClass.name,
              level: schoolClass.level,
              academicYearId: schoolClass.academicYearId,
            }))}
            academicYears={academicYears.map((year) => ({
              id: year.id,
              label: year.label,
            }))}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Account status", student.user.status.toLowerCase()],
          [
            "Attendance rate",
            attendanceRate === null ? "—" : `${attendanceRate}%`,
          ],
          [
            "Grade average",
            gradeAverage === null ? "—" : `${gradeAverage.toFixed(2)} / 20`,
          ],
          ["Absences", String(absent)],
        ].map(([label, value]) => (
          <Card key={label} className="bg-muted border-border p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-foreground capitalize">
              {value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card border-border p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
            <UserRound className="h-5 w-5" />
            Personal information
          </h2>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Full name</dt>
              <dd className="mt-1 font-medium text-foreground">
                {student.firstName} {student.lastName}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Student code</dt>
              <dd className="mt-1 font-medium text-foreground">
                {student.studentCode}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Gender</dt>
              <dd className="mt-1 font-medium text-foreground">
                {student.gender === "MALE" ? "Male" : "Female"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Birth date</dt>
              <dd className="mt-1 font-medium text-foreground">
                {student.birthDate
                  ? student.birthDate.toISOString().slice(0, 10)
                  : "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium text-foreground">
                <Mail className="h-4 w-4" />
                {student.user.email}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="bg-card border-border p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
            <GraduationCap className="h-5 w-5" />
            Enrollment
          </h2>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Class</dt>
              <dd className="mt-1 font-medium text-foreground">
                {student.class.name}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Level</dt>
              <dd className="mt-1 font-medium text-foreground">
                {student.class.level}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Academic year</dt>
              <dd className="mt-1 font-medium text-foreground">
                {student.academicYear.label}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Account created</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium text-foreground">
                <CalendarDays className="h-4 w-4" />
                {student.user.createdAt.toISOString().slice(0, 10)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card className="overflow-hidden bg-card border-border">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-foreground">
            Recent grades
          </h2>
          <p className="text-sm text-muted-foreground">
            Read-only academic performance
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Score</th>
                <th className="px-5 py-3">Comment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {student.grades.map((grade) => (
                <tr key={grade.id} className="text-foreground">
                  <td className="px-5 py-3">{grade.period.label}</td>
                  <td className="px-5 py-3">
                    {grade.teacherClassSubject.subject.name}
                  </td>
                  <td className="px-5 py-3 font-medium">
                    {Number(grade.score).toFixed(2)} / 20
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {grade.comment || "—"}
                  </td>
                </tr>
              ))}
              {student.grades.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-muted-foreground"
                  >
                    No grades recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden bg-card border-border">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold text-foreground">
            Recent attendance
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Slot</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Departure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {student.attendanceRecords.map((record) => (
                <tr key={record.id} className="text-foreground">
                  <td className="px-5 py-3">
                    {record.attendanceSession.date.toISOString().slice(0, 10)}
                  </td>
                  <td className="px-5 py-3">
                    {record.attendanceSession.period.label}
                  </td>
                  <td className="px-5 py-3 capitalize">
                    {record.attendanceSession.slot.toLowerCase()}
                  </td>
                  <td className="px-5 py-3 font-medium capitalize">
                    {record.status.toLowerCase()}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {record.leftAt
                      ? record.leftAt.toISOString().slice(11, 16)
                      : "—"}
                  </td>
                </tr>
              ))}
              {student.attendanceRecords.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-muted-foreground"
                  >
                    No attendance records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
