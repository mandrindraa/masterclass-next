import { auth } from "@/auth";
import { Card } from "@/components/ui/card";
import { NavTitle } from "@/components/ui/nav-title";
import {
  formatAttendanceDate,
  formatAttendanceTime,
  getAttendanceStatusBadgeClass,
} from "@/lib/attendance-ui";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function TeacherAttendanceHistoryPage() {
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

  const total = teacher.attendanceRecords.length;
  const present = teacher.attendanceRecords.filter(
    (record) => record.status === "PRESENT",
  ).length;
  const absent = teacher.attendanceRecords.filter(
    (record) => record.status === "ABSENT",
  ).length;
  const late = teacher.attendanceRecords.filter(
    (record) => record.status === "LATE",
  ).length;
  const departures = teacher.attendanceRecords.filter(
    (record) => record.leftAt !== null,
  ).length;
  const rate = total ? Math.round(((present + late) / total) * 100) : null;

  return (
    <div className="space-y-8">
      <NavTitle
        h1="My Attendance"
        h2="Review your arrival, status, and departure history"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Attendance Rate", value: rate === null ? "—" : `${rate}%` },
          { label: "Present", value: String(present) },
          { label: "Absent", value: String(absent) },
          { label: "Late", value: String(late) },
          { label: "Departures", value: String(departures) },
        ].map((stat) => (
          <Card key={stat.label} className="border-border bg-muted p-5">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-1 text-3xl font-semibold text-foreground">
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Slot</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Arrival</th>
              <th className="px-4 py-3">Departure</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {teacher.attendanceRecords.map((record) => (
              <tr key={record.id} className="text-foreground">
                <td className="px-4 py-3 font-medium">
                  {formatAttendanceDate(record.attendanceSession.date)}
                </td>
                <td className="px-4 py-3 capitalize">
                  {record.attendanceSession.slot.toLowerCase()}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getAttendanceStatusBadgeClass(record.status)}`}
                  >
                    {record.status.toLowerCase()}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {record.status === "ABSENT"
                    ? "—"
                    : formatAttendanceTime(record.scannedAt)}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatAttendanceTime(record.leftAt)}
                </td>
              </tr>
            ))}
            {teacher.attendanceRecords.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No attendance records yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
