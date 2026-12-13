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

  const [totalTeachers, totalStudents, activeClasses, pendingValidations] =
    await Promise.all([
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
    ]);

  return {
    activeYear,
    totalTeachers,
    totalStudents,
    activeClasses,
    pendingValidations,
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

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card variant="contrast" className="p-6">
          <p className="text-primary-foreground/70 text-sm mb-2">
            Total Teachers
          </p>
          <p className="text-3xl font-bold text-primary-foreground">
            {data.totalTeachers}
          </p>
        </Card>
        <Card variant="contrast" className="p-6">
          <p className="text-primary-foreground/70 text-sm mb-2">
            Students in Active Year
          </p>
          <p className="text-3xl font-bold text-primary-foreground">
            {data.totalStudents}
          </p>
        </Card>
        <Card variant="contrast" className="p-6">
          <p className="text-primary-foreground/70 text-sm mb-2">
            Active Classes
          </p>
          <p className="text-3xl font-bold text-primary-foreground">
            {data.activeClasses}
          </p>
        </Card>
        <Card variant="contrast" className="p-6">
          <p className="text-primary-foreground/70 text-sm mb-2">
            Pending Validations
          </p>
          <p className="text-3xl font-bold text-primary-foreground">
            {data.pendingValidations}
          </p>
        </Card>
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
    </div>
  );
}
