import { auth } from "@/auth";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NavTitle } from "@/components/ui/nav-title";
import { formatAttendanceDate } from "@/lib/attendance-ui";
import { Role, UserStatus } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  LogOut,
  Users,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AttendanceForm } from "./attendance-form";
import { TeacherAttendanceForm } from "./teacher-attendance-form";

export default async function AttendancePage() {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) redirect("/dashboard");

  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );

  const [
    academicYear,
    recentSessions,
    recentTeacherSessions,
    activeTeacherCount,
    totalTeacherCount,
    todayTeacherRecords,
  ] = await Promise.all([
    prisma.academicYear.findFirst({
      where: { isActive: true },
      include: { periods: { orderBy: { number: "asc" } } },
    }),
    prisma.attendanceSession.findMany({
      take: 8,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        class: { select: { name: true } },
        period: { select: { label: true } },
        _count: { select: { records: true } },
      },
    }),
    prisma.teacherAttendanceSession.findMany({
      take: 10,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        records: { select: { status: true, leftAt: true } },
      },
    }),
    prisma.teacher.count({
      where: { user: { status: UserStatus.ACTIVE } },
    }),
    prisma.teacher.count(),
    prisma.teacherAttendanceRecord.findMany({
      where: { attendanceSession: { date: todayUtc } },
      select: { status: true, leftAt: true, teacherId: true },
    }),
  ]);

  const classes = academicYear
    ? await prisma.class.findMany({
        where: { academicYearId: academicYear.id },
        orderBy: { name: "asc" },
        select: { id: true, name: true, level: true },
      })
    : [];

  const openTeacherSessions = recentTeacherSessions.filter(
    (item) => !item.isClosed,
  ).length;
  const teachersPresentToday = new Set(
    todayTeacherRecords
      .filter((record) => record.status !== "ABSENT")
      .map((record) => record.teacherId),
  ).size;
  const teachersDepartedToday = new Set(
    todayTeacherRecords
      .filter((record) => record.leftAt !== null)
      .map((record) => record.teacherId),
  ).size;

  return (
    <div className="space-y-8">
      <NavTitle
        h1="Attendance"
        h2="Start and review student and teacher QR attendance sessions"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Active Teachers",
            value: `${activeTeacherCount} / ${totalTeacherCount}`,
            icon: Users,
          },
          {
            label: "Open Teacher Sessions",
            value: String(openTeacherSessions),
            icon: Clock3,
          },
          {
            label: "Teachers Present Today",
            value: String(teachersPresentToday),
            icon: CheckCircle2,
          },
          {
            label: "Teachers Departed Today",
            value: String(teachersDepartedToday),
            icon: LogOut,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="relative overflow-hidden p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                    {stat.value}
                  </p>
                </div>
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-0.5 bg-linear-to-r from-primary/0 via-primary/50 to-primary/0" />
            </Card>
          );
        })}
      </div>

      <section className="space-y-4">
        <TeacherAttendanceForm />

        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <CalendarCheck2 className="h-5 w-5" />
              Recent teacher sessions
            </h2>
            <p className="text-sm text-muted-foreground">
              Track teacher arrivals, departures, and open scanning sessions.
            </p>
          </div>
          <Link
            href="/dashboard/admin/teachers"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Teacher directory
          </Link>
        </div>

        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Slot</th>
                <th className="px-4 py-3 font-medium">Present</th>
                <th className="px-4 py-3 font-medium">Absent</th>
                <th className="px-4 py-3 font-medium">Departed</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentTeacherSessions.map((teacherSession) => {
                const presentCount = teacherSession.records.filter(
                  (record) => record.status !== "ABSENT",
                ).length;
                const absentCount = teacherSession.records.filter(
                  (record) => record.status === "ABSENT",
                ).length;
                const departedCount = teacherSession.records.filter(
                  (record) => record.leftAt !== null,
                ).length;

                return (
                  <tr key={teacherSession.id} className="text-foreground">
                    <td className="px-4 py-3 font-medium">
                      {formatAttendanceDate(teacherSession.date)}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      {teacherSession.slot.toLowerCase()}
                    </td>
                    <td className="px-4 py-3">{presentCount}</td>
                    <td className="px-4 py-3">{absentCount}</td>
                    <td className="px-4 py-3">{departedCount}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          teacherSession.isClosed
                            ? "border-border bg-muted text-muted-foreground"
                            : "border-success/30 bg-success/15 text-success"
                        }`}
                      >
                        {teacherSession.isClosed ? "Closed" : "Open"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/dashboard/admin/attendance/teachers?sessionId=${teacherSession.id}`}
                        className={buttonVariants({
                          variant: teacherSession.isClosed
                            ? "outline"
                            : "default",
                          size: "sm",
                        })}
                      >
                        {teacherSession.isClosed ? "View" : "Open scanner"}
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {recentTeacherSessions.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No teacher attendance sessions have been recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <AttendanceForm
          academicYear={
            academicYear
              ? {
                  id: academicYear.id,
                  label: academicYear.label,
                  periods: academicYear.periods.map((period) => ({
                    id: period.id,
                    label: period.label,
                  })),
                }
              : null
          }
          classes={classes}
        />

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Recent student sessions
          </h2>
          <p className="text-sm text-muted-foreground">
            Review the class attendance sessions recorded by the school.
          </p>
        </div>
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Class</th>
                <th className="px-4 py-3 font-medium">Period</th>
                <th className="px-4 py-3 font-medium">Slot</th>
                <th className="px-4 py-3 font-medium">Scanned</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentSessions.map((attendanceSession) => (
                <tr key={attendanceSession.id} className="text-foreground">
                  <td className="px-4 py-3 font-medium">
                    {formatAttendanceDate(attendanceSession.date)}
                  </td>
                  <td className="px-4 py-3">{attendanceSession.class.name}</td>
                  <td className="px-4 py-3">
                    {attendanceSession.period.label}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {attendanceSession.slot.toLowerCase()}
                  </td>
                  <td className="px-4 py-3">
                    {attendanceSession._count.records}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        attendanceSession.isClosed
                          ? "border-border bg-muted text-muted-foreground"
                          : "border-success/30 bg-success/15 text-success"
                      }`}
                    >
                      {attendanceSession.isClosed ? "Closed" : "Open"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/dashboard/admin/attendance/scan?sessionId=${attendanceSession.id}`}
                      className={buttonVariants({
                        variant: attendanceSession.isClosed
                          ? "outline"
                          : "default",
                        size: "sm",
                      })}
                    >
                      {attendanceSession.isClosed ? "View" : "Open scanner"}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
              {recentSessions.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No student attendance sessions have been recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
