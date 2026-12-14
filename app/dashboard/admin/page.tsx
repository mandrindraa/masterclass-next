import { Card } from "@/components/ui/card";
import { NavTitle } from "@/components/ui/nav-title";
import prisma from "@/lib/prisma";
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CalendarRange,
  Clock3,
  GraduationCap,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";

const stats = async () => {
  const activeYear = await prisma.academicYear.findFirst({
    where: { isActive: true },
    select: {
      id: true,
      label: true,
      startDate: true,
      endDate: true,
      periodCount: true,
    },
  });

  const [
    totalTeachers,
    totalStudents,
    activeClasses,
    unreadAlerts,
    attendanceRecords,
    classEnrollments,
    recentStudents,
    recentSessions,
    recentTeacherSessions,
    recentAlerts,
  ] = await Promise.all([
    prisma.teacher.count(),
    prisma.student.count({
      where: activeYear ? { academicYearId: activeYear.id } : undefined,
    }),
    prisma.class.count({
      where: activeYear ? { academicYearId: activeYear.id } : undefined,
    }),
    prisma.absenceAlert.count({
      where: { acknowledged: false },
    }),
    prisma.attendanceRecord.findMany({
      where: activeYear
        ? { attendanceSession: { period: { academicYearId: activeYear.id } } }
        : {},
      select: {
        status: true,
        attendanceSession: { select: { date: true } },
      },
      take: 1000,
      orderBy: { scannedAt: "desc" },
    }),
    prisma.class.findMany({
      where: activeYear ? { academicYearId: activeYear.id } : undefined,
      select: {
        id: true,
        name: true,
        level: true,
        _count: { select: { students: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.student.findMany({
      where: activeYear ? { academicYearId: activeYear.id } : undefined,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        studentCode: true,
        class: { select: { name: true } },
      },
      orderBy: { studentCode: "desc" },
      take: 5,
    }),
    prisma.attendanceSession.findMany({
      where: activeYear
        ? { period: { academicYearId: activeYear.id } }
        : undefined,
      select: {
        id: true,
        date: true,
        slot: true,
        isClosed: true,
        class: { select: { name: true } },
        period: { select: { label: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
    prisma.teacherAttendanceSession.findMany({
      select: {
        id: true,
        date: true,
        slot: true,
        isClosed: true,
        _count: { select: { records: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
    prisma.absenceAlert.findMany({
      where: { acknowledged: false },
      select: {
        id: true,
        sentAt: true,
        student: {
          select: { firstName: true, lastName: true, studentCode: true },
        },
      },
      orderBy: { sentAt: "desc" },
      take: 5,
    }),
  ]);

  return {
    activeYear,
    totalTeachers,
    totalStudents,
    activeClasses,
    unreadAlerts,
    attendanceRecords,
    classEnrollments,
    recentStudents,
    recentSessions,
    recentTeacherSessions,
    recentAlerts,
  };
};

export default async function AdminDashboard() {
  const data = await stats();

  const maxClassEnrollment = Math.max(
    1,
    ...data.classEnrollments.map((schoolClass) => schoolClass._count.students),
  );

  const recentActivity = [
    ...data.recentAlerts.map((alert) => ({
      id: `alert-${alert.id}`,
      date: alert.sentAt,
      title: `${alert.student.firstName} ${alert.student.lastName}`,
      description: `Absence alert · ${alert.student.studentCode}`,
      href: "/dashboard/admin/alerts",
      icon: AlertCircle,
    })),
    ...data.recentSessions.map((session) => ({
      id: `session-${session.id}`,
      date: session.date,
      title: `${session.class.name} attendance ${session.isClosed ? "closed" : "updated"}`,
      description: `${session.period.label} · ${session.slot.toLowerCase()}`,
      href: "/dashboard/admin/attendance",
      icon: BarChart3,
    })),
    ...data.recentTeacherSessions.map((session) => ({
      id: `teacher-session-${session.id}`,
      date: session.date,
      title: `Teacher attendance ${session.isClosed ? "closed" : "open"}`,
      description: `${session.slot.toLowerCase()} · ${session._count.records} recorded`,
      href: `/dashboard/admin/attendance/teachers?sessionId=${session.id}`,
      icon: Users,
    })),
  ]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 6);

  const quickLinks = [
    {
      title: "Academic years",
      description: "Create and manage school years",
      href: "/dashboard/admin/academic-years",
      icon: CalendarRange,
    },
    {
      title: "Classes",
      description: "Manage classes for the active year",
      href: "/dashboard/admin/classes",
      icon: BookOpen,
    },
    {
      title: "Students",
      description: "View and enroll students",
      href: "/dashboard/admin/students",
      icon: GraduationCap,
    },
    {
      title: "Attendance",
      description: "Create and review attendance sessions",
      href: "/dashboard/admin/attendance",
      icon: BarChart3,
    },
    {
      title: "Teachers",
      description: "Validate and manage teachers",
      href: "/dashboard/admin/teachers",
      icon: Users,
    },
    {
      title: "Alerts",
      description: "Review absence notifications",
      href: "/dashboard/admin/alerts",
      icon: AlertCircle,
    },
  ];

  return (
    <div className="space-y-8">
      <NavTitle
        h1="Admin Dashboard"
        h2="Overview of your administration panel"
      />

      {data.activeYear ? (
        (() => {
          const now = Date.now();
          const start = data.activeYear.startDate.getTime();
          const end = data.activeYear.endDate.getTime();
          const progress =
            end > start
              ? Math.min(
                  100,
                  Math.max(
                    0,
                    Math.round(((now - start) / (end - start)) * 100),
                  ),
                )
              : 100;
          const startLabel = data.activeYear.startDate.toLocaleDateString(
            "en-US",
            {
              month: "short",
              day: "numeric",
              year: "numeric",
            },
          );
          const endLabel = data.activeYear.endDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          });

          return (
            <Card className="overflow-hidden p-5">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <CalendarRange className="size-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-primary">
                      Active academic year
                    </p>
                    <p className="mt-1 text-xl font-semibold text-foreground">
                      {data.activeYear.label}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {startLabel} — {endLabel}{" "}
                      <span aria-hidden="true">·</span>{" "}
                      {data.activeYear.periodCount} periods
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-64">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Year progress</span>
                    <span className="font-semibold text-foreground">
                      {progress}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>
            </Card>
          );
        })()
      ) : (
        <Card className="p-5">
          <p className="font-medium text-foreground">No active academic year</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create or activate an academic year to begin school operations.
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Teachers", value: data.totalTeachers, icon: Users },
          {
            label: "Students in Active Year",
            value: data.totalStudents,
            icon: GraduationCap,
          },
          {
            label: "Active Classes",
            value: data.activeClasses,
            icon: BookOpen,
          },
          {
            label: "Unread Absence Alerts",
            value: data.unreadAlerts,
            icon: AlertCircle,
            href: "/dashboard/admin/alerts",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          const card = (
            <Card className="relative overflow-hidden p-5 transition-colors hover:border-primary/40">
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

          return "href" in stat && typeof stat.href === "string" ? (
            <Link key={stat.label} href={stat.href}>
              {card}
            </Link>
          ) : (
            <div key={stat.label}>{card}</div>
          );
        })}
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Quick links</h2>
          <p className="text-sm text-muted-foreground">
            Jump directly to common administration areas.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="group rounded-lg border border-border bg-card p-4 transition-colors hover:border-ring hover:bg-muted/50"
              >
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <p className="font-medium">{link.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {link.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                Attendance overview
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Active academic year
              </p>
            </div>
            <BarChart3 className="size-5 text-primary" aria-hidden="true" />
          </div>
          {data.attendanceRecords.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No attendance records yet
            </p>
          ) : (
            <div className="mt-6 space-y-5">
              {[
                {
                  label: "Present",
                  value: data.attendanceRecords.filter(
                    (record) => record.status === "PRESENT",
                  ).length,
                  color: "bg-success",
                },
                {
                  label: "Absent",
                  value: data.attendanceRecords.filter(
                    (record) => record.status === "ABSENT",
                  ).length,
                  color: "bg-destructive",
                },
                {
                  label: "Late",
                  value: data.attendanceRecords.filter(
                    (record) => record.status === "LATE",
                  ).length,
                  color: "bg-warning",
                },
              ].map((item) => {
                const percentage = Math.round(
                  (item.value / data.attendanceRecords.length) * 100,
                );
                return (
                  <div key={item.label}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <span
                          className={`size-2.5 rounded-full ${item.color}`}
                        />
                        {item.label}
                      </span>
                      <span className="font-semibold text-foreground">
                        {percentage}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                Students by class
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Active academic year
              </p>
            </div>
            <Users className="size-5 text-primary" aria-hidden="true" />
          </div>
          {data.classEnrollments.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No classes created yet
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {data.classEnrollments.map((schoolClass) => {
                const count = schoolClass._count.students;
                const percentage = Math.round(
                  (count / maxClassEnrollment) * 100,
                );
                return (
                  <div key={schoolClass.id}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-foreground">
                        {schoolClass.name}
                      </span>
                      <span className="text-muted-foreground">
                        {count} students
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-semibold text-foreground">Recent activity</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Latest attendance updates and alerts
              </p>
            </div>
            <Clock3 className="size-5 text-primary" aria-hidden="true" />
          </div>
          {recentActivity.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No recent activity
            </p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {recentActivity.map((activity) => {
                const Icon = activity.icon;
                return (
                  <Link
                    key={activity.id}
                    href={activity.href}
                    className="flex items-center gap-3 py-3 transition-opacity hover:opacity-70"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {activity.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {activity.description}
                      </p>
                    </div>
                    <time className="shrink-0 text-xs text-muted-foreground">
                      {activity.date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </time>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div>
            <h2 className="font-semibold text-foreground">Quick actions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Common administrative tasks
            </p>
          </div>
          <div className="mt-4 grid gap-2">
            <Link
              href="/dashboard/admin/students"
              className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <UserPlus className="size-4 text-primary" aria-hidden="true" />{" "}
              Add student
            </Link>
            <Link
              href="/dashboard/admin/classes"
              className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <Plus className="size-4 text-primary" aria-hidden="true" /> Create
              class
            </Link>
            <Link
              href="/dashboard/admin/attendance"
              className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <BarChart3 className="size-4 text-primary" aria-hidden="true" />{" "}
              Record attendance
            </Link>
            <Link
              href="/dashboard/admin/academic-years"
              className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <CalendarRange
                className="size-4 text-primary"
                aria-hidden="true"
              />{" "}
              Manage academic year
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
