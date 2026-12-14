// app/dashboard/admin/teachers/[id]/page.tsx
import { auth } from "@/auth";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  formatAttendanceDate,
  formatAttendanceTime,
  getAttendanceStatusBadgeClass,
} from "@/lib/attendance-ui";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  Download,
  Mail,
  QrCode,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";

export default async function TeacherDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) redirect("/dashboard");

  const { id } = await params;
  const teacher = await prisma.teacher.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, status: true, createdAt: true } },
      validator: { select: { email: true } },
      attendanceRecords: {
        include: {
          attendanceSession: true,
        },
        orderBy: [
          { attendanceSession: { date: "desc" } },
          { scannedAt: "desc" },
        ],
      },
    },
  });

  if (!teacher) notFound();

  const totalAttendance = teacher.attendanceRecords.length;
  const presentCount = teacher.attendanceRecords.filter(
    (record) => record.status === "PRESENT",
  ).length;
  const absentCount = teacher.attendanceRecords.filter(
    (record) => record.status === "ABSENT",
  ).length;
  const lateCount = teacher.attendanceRecords.filter(
    (record) => record.status === "LATE",
  ).length;
  const departureCount = teacher.attendanceRecords.filter(
    (record) => record.leftAt !== null,
  ).length;
  const attendanceRate = totalAttendance
    ? Math.round(((presentCount + lateCount) / totalAttendance) * 100)
    : null;

  const qrDataUrl = await QRCode.toDataURL(teacher.teacherCode, {
    margin: 2,
    width: 220,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-foreground">
            {teacher.firstName} {teacher.lastName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Teacher profile · <span className="font-mono">{teacher.teacherCode}</span>
          </p>
        </div>
        <Link
          href="/dashboard/admin/teachers"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to teachers
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          ["Account status", teacher.user.status.toLowerCase()],
          [
            "Attendance rate",
            attendanceRate === null ? "—" : `${attendanceRate}%`,
          ],
          ["Sessions", String(totalAttendance)],
          ["Present", String(presentCount)],
          ["Absent", String(absentCount)],
          ["Departures", String(departureCount)],
        ].map(([label, value]) => (
          <Card key={label} className="bg-muted border-border p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold capitalize text-foreground">
              {value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-card border-border p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
            <UserRound className="h-5 w-5" />
            Personal information
          </h2>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Full name</dt>
              <dd className="mt-1 font-medium text-foreground">
                {teacher.firstName} {teacher.lastName}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Phone</dt>
              <dd className="mt-1 font-medium text-foreground">
                {teacher.phone || "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Teacher QR Code</dt>
              <dd className="mt-1 font-mono font-medium text-foreground">
                {teacher.teacherCode}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium text-foreground">
                <Mail className="h-4 w-4 shrink-0" />
                <span className="truncate">{teacher.user.email}</span>
              </dd>
            </div>
          </dl>
          <p className="mt-5 rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
            Personal information is managed by the teacher and is read-only for
            administrators.
          </p>
        </Card>

        <Card className="bg-card border-border p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
            <ShieldCheck className="h-5 w-5" />
            Account and validation
          </h2>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="mt-1 font-medium capitalize text-foreground">
                {teacher.user.status.toLowerCase()}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Late arrivals</dt>
              <dd className="mt-1 font-medium text-foreground">
                {lateCount}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Validated</dt>
              <dd className="mt-1 font-medium text-foreground">
                {teacher.validatedAt
                  ? formatAttendanceDate(teacher.validatedAt)
                  : "Not validated"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Validated by</dt>
              <dd className="mt-1 truncate font-medium text-foreground">
                {teacher.validator?.email || "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Account created</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium text-foreground">
                <CalendarDays className="h-4 w-4" />
                {formatAttendanceDate(teacher.user.createdAt)}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="bg-card border-border p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
            <QrCode className="h-5 w-5" />
            QR Identity Badge
          </h2>
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="rounded-lg border border-border bg-background p-2">
              <Image
                src={qrDataUrl}
                alt={`QR code for ${teacher.teacherCode}`}
                width={144}
                height={144}
                className="size-36"
                unoptimized
              />
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              {teacher.teacherCode}
            </p>
            <a
              href={qrDataUrl}
              download={`${teacher.teacherCode}-qr.png`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Download className="mr-2 h-4 w-4" />
              Download QR
            </a>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden bg-card border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <CalendarCheck2 className="h-5 w-5" />
              Attendance Records
            </h2>
            <p className="text-sm text-muted-foreground">
              Dedicated arrival, status, and departure history for this teacher
            </p>
          </div>
          <Link
            href="/dashboard/admin/attendance"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Manage attendance sessions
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
              {teacher.attendanceRecords.map((record) => (
                <tr key={record.id} className="text-foreground">
                  <td className="px-5 py-3 font-medium">
                    <Link
                      href={`/dashboard/admin/attendance/teachers?sessionId=${record.attendanceSessionId}`}
                      className="hover:underline"
                    >
                      {formatAttendanceDate(record.attendanceSession.date)}
                    </Link>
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
              {teacher.attendanceRecords.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-muted-foreground"
                  >
                    No attendance records found.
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
