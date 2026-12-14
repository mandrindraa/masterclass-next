import { auth } from "@/auth";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NavTitle } from "@/components/ui/nav-title";
import {
  formatAttendanceDate,
  formatAttendanceTime,
  getAttendanceStatusBadgeClass,
} from "@/lib/attendance-ui";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  LogOut,
  QrCode,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function TeacherDashboard() {
  const session = await auth();
  if (!session || session.user?.role !== Role.TEACHER || !session.user.id) {
    redirect("/dashboard");
  }

  const teacher = await prisma.teacher.findUnique({
    where: { userId: session.user.id },
    include: {
      attendanceRecords: {
        include: { attendanceSession: true },
        orderBy: [
          { attendanceSession: { date: "desc" } },
          { scannedAt: "desc" },
        ],
      },
    },
  });

  if (!teacher) redirect("/profile");

  const totalSessions = teacher.attendanceRecords.length;
  const presentCount = teacher.attendanceRecords.filter(
    (record) => record.status === "PRESENT",
  ).length;
  const lateCount = teacher.attendanceRecords.filter(
    (record) => record.status === "LATE",
  ).length;
  const absentCount = teacher.attendanceRecords.filter(
    (record) => record.status === "ABSENT",
  ).length;
  const departureCount = teacher.attendanceRecords.filter(
    (record) => record.leftAt !== null,
  ).length;
  const attendanceRate = totalSessions
    ? Math.round(((presentCount + lateCount) / totalSessions) * 100)
    : null;

  const recentRecords = teacher.attendanceRecords.slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <NavTitle
          h1={`Welcome, ${teacher.firstName}`}
          h2={`Teacher dashboard · ${teacher.teacherCode}`}
        />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/teacher/qr-code"
            className={buttonVariants({ variant: "outline" })}
          >
            <QrCode className="mr-2 h-4 w-4" />
            My QR Code
          </Link>
          <Link
            href="/dashboard/teacher/attendance"
            className={buttonVariants({ variant: "default" })}
          >
            <CalendarCheck2 className="mr-2 h-4 w-4" />
            Full Attendance Log
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Attendance Rate",
            value: attendanceRate === null ? "—" : `${attendanceRate}%`,
            icon: BarChart3,
          },
          {
            label: "Present Sessions",
            value: presentCount,
            icon: CheckCircle2,
          },
          {
            label: "Absences",
            value: absentCount,
            icon: CalendarCheck2,
          },
          {
            label: "Departures Recorded",
            value: departureCount,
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

      <Card className="overflow-hidden border-border bg-card">
        <div className="flex items-center justify-between border-b border-border p-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Recent attendance
            </h2>
            <p className="text-sm text-muted-foreground">
              Your latest check-ins and departures
            </p>
          </div>
          <Link
            href="/dashboard/teacher/attendance"
            className="text-sm font-medium text-primary hover:underline"
          >
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Slot</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Arrival</th>
                <th className="px-5 py-3">Departure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentRecords.map((record) => (
                <tr key={record.id} className="text-foreground">
                  <td className="px-5 py-3 font-medium">
                    {formatAttendanceDate(record.attendanceSession.date)}
                  </td>
                  <td className="px-5 py-3 capitalize">
                    {record.attendanceSession.slot.toLowerCase()}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getAttendanceStatusBadgeClass(record.status)}`}
                    >
                      {record.status.toLowerCase()}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {record.status === "ABSENT"
                      ? "—"
                      : formatAttendanceTime(record.scannedAt)}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {formatAttendanceTime(record.leftAt)}
                  </td>
                </tr>
              ))}
              {recentRecords.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-muted-foreground"
                  >
                    No attendance records yet. Present your QR code at check-in.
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
