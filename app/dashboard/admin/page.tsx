import { Card } from "@/components/ui/card";
import { NavTitle } from "@/components/ui/nav-title";
import prisma from "@/lib/prisma";
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CalendarRange,
  GraduationCap,
  Users,
} from "lucide-react";
import Link from "next/link";

const stats = async () => {
  const activeYear = await prisma.academicYear.findFirst({
    where: { isActive: true },
    select: { id: true, label: true },
  });

  const [
    totalTeachers,
    totalStudents,
    activeClasses,
    pendingValidations,
    genderDistribution,
  ] = await Promise.all([
    prisma.teacher.count(),
    prisma.student.count({
      where: activeYear ? { academicYearId: activeYear.id } : undefined,
    }),
    prisma.class.count({
      where: activeYear ? { academicYearId: activeYear.id } : undefined,
    }),
    prisma.user.count({
      where: { status: "PENDING" },
    }),
    prisma.student.groupBy({
      by: ["gender"],
      where: activeYear ? { academicYearId: activeYear.id } : undefined,
      _count: { gender: true },
    }),
  ]);

  const maleStudents =
    genderDistribution.find((group) => group.gender === "MALE")?._count
      .gender ?? 0;
  const femaleStudents =
    genderDistribution.find((group) => group.gender === "FEMALE")?._count
      .gender ?? 0;

  return {
    activeYear,
    totalTeachers,
    totalStudents,
    activeClasses,
    pendingValidations,
    maleStudents,
    femaleStudents,
  };
};

export default async function AdminDashboard() {
  const data = await stats();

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
        h2={
          data.activeYear
            ? `Active academic year: ${data.activeYear.label}`
            : "No active academic year"
        }
      />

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
            label: "Pending Validations",
            value: data.pendingValidations,
            icon: AlertCircle,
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

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                Student distribution
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Male and female students
              </p>
            </div>
            <GraduationCap className="size-5 text-primary" aria-hidden="true" />
          </div>
          <div className="mt-6 flex items-center gap-6">
            {(() => {
              const total = data.maleStudents + data.femaleStudents;
              const malePercent = total ? (data.maleStudents / total) * 100 : 0;
              return (
                <div
                  className="relative flex size-32 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(var(--primary) 0 ${malePercent}%, oklch(0.62 0.16 210) ${malePercent}% 100%)`,
                  }}
                >
                  <div className="flex size-20 items-center justify-center rounded-full bg-card text-center">
                    <div>
                      <p className="text-2xl font-bold text-foreground">
                        {data.totalStudents}
                      </p>
                      <p className="text-xs text-muted-foreground">Students</p>
                    </div>
                  </div>
                </div>
              );
            })()}
            <div className="min-w-0 flex-1 space-y-4">
              {[
                {
                  label: "Male",
                  value: data.maleStudents,
                  color: "bg-primary",
                },
                {
                  label: "Female",
                  value: data.femaleStudents,
                  color: "bg-chart-2",
                },
              ].map((item) => {
                const total = data.maleStudents + data.femaleStudents;
                const percentage = total
                  ? Math.round((item.value / total) * 100)
                  : 0;
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between gap-3 text-sm">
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
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.value} students
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
