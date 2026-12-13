import { auth } from "@/auth";
import { Card } from "@/components/ui/card";
import { NavTitle } from "@/components/ui/nav-title";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { BarChart3, CalendarDays, GraduationCap } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function StudentDashboard() {
  const session = await auth();
  if (!session || session.user?.role !== Role.STUDENT || !session.user.id)
    redirect("/dashboard");

  const student = await prisma.student.findUnique({
    where: { userId: session.user.id },
    include: {
      class: true,
      academicYear: { include: { periods: { orderBy: { number: "asc" } } } },
      grades: {
        include: { teacherClassSubject: { include: { subject: true } } },
      },
      attendanceRecords: { select: { status: true } },
    },
  });

  if (!student) redirect("/profile");

  const totalCoefficient = student.grades.reduce(
    (sum, grade) => sum + grade.teacherClassSubject.subject.coefficient,
    0,
  );
  const weightedTotal = student.grades.reduce(
    (sum, grade) =>
      sum + Number(grade.score) * grade.teacherClassSubject.subject.coefficient,
    0,
  );
  const average = totalCoefficient ? weightedTotal / totalCoefficient : null;
  const attended = student.attendanceRecords.filter(
    (record) => record.status !== "ABSENT",
  ).length;
  const attendanceRate = student.attendanceRecords.length
    ? Math.round((attended / student.attendanceRecords.length) * 100)
    : null;

  return (
    <div className="space-y-8">
      <NavTitle
        h1={`Welcome, ${student.firstName}`}
        h2={`${student.class.name} · ${student.academicYear.label}`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "General Average",
            value: average === null ? "--" : `${average.toFixed(2)}/20`,
            icon: GraduationCap,
          },
          {
            label: "Current Period",
            value: student.academicYear.periods[0]?.label ?? "--",
            icon: CalendarDays,
          },
          {
            label: "Attendance",
            value: attendanceRate === null ? "--" : `${attendanceRate}%`,
            icon: BarChart3,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="relative overflow-hidden p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-3 truncate text-3xl font-bold tracking-tight text-foreground">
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
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Grade summary
          </h2>
          <Link
            href="/dashboard/student/grades"
            className="text-sm text-foreground hover:text-foreground"
          >
            View all grades
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {student.grades.slice(0, 6).map((grade) => (
            <Card key={grade.id} className="border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-foreground">
                    {grade.teacherClassSubject.subject.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Coefficient {grade.teacherClassSubject.subject.coefficient}
                  </p>
                </div>
                <p className="font-semibold text-foreground">
                  {Number(grade.score).toFixed(2)}/20
                </p>
              </div>
            </Card>
          ))}
          {student.grades.length === 0 && (
            <Card className="border-border bg-card p-5 text-sm text-muted-foreground">
              Grades will appear here once your teachers publish them.
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
