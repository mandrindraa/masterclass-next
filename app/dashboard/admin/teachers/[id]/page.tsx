// app/dashboard/admin/teachers/[id]/page.tsx
import { auth } from "@/auth";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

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
      teacherClassSubjects: {
        include: {
          class: true,
          subject: true,
          academicYear: true,
          _count: { select: { courses: true, grades: true } },
        },
        orderBy: [
          { academicYear: { startDate: "desc" } },
          { class: { name: "asc" } },
        ],
      },
    },
  });

  if (!teacher) notFound();

  const courseCount = teacher.teacherClassSubjects.reduce(
    (sum, assignment) => sum + assignment._count.courses,
    0,
  );
  const gradeCount = teacher.teacherClassSubjects.reduce(
    (sum, assignment) => sum + assignment._count.grades,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex justify-between">
          <h1 className="text-3xl font-bold text-foreground">
            {teacher.firstName} {teacher.lastName}
          </h1>
          <Link
            href="/dashboard/admin/teachers"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to teachers
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">
          Teacher profile · Read-only
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Account status", teacher.user.status.toLowerCase()],
          ["Assignments", String(teacher.teacherClassSubjects.length)],
          ["Courses", String(courseCount)],
          ["Grades", String(gradeCount)],
        ].map(([label, value]) => (
          <Card key={label} className="bg-muted border-border p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold capitalize text-foreground">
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
              <dt className="text-muted-foreground">Email</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium text-foreground">
                <Mail className="h-4 w-4" />
                {teacher.user.email}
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
              <dt className="text-muted-foreground">Validated</dt>
              <dd className="mt-1 font-medium text-foreground">
                {teacher.validatedAt
                  ? teacher.validatedAt.toISOString().slice(0, 10)
                  : "Not validated"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Validated by</dt>
              <dd className="mt-1 font-medium text-foreground">
                {teacher.validator?.email || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Account created</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium text-foreground">
                <CalendarDays className="h-4 w-4" />
                {teacher.user.createdAt.toISOString().slice(0, 10)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card className="overflow-hidden bg-card border-border">
        <div className="border-b border-border p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <BookOpen className="h-5 w-5" />
            Teaching assignments
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="px-5 py-3">Academic year</th>
                <th className="px-5 py-3">Class</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Courses</th>
                <th className="px-5 py-3">Grades</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {teacher.teacherClassSubjects.map((assignment) => (
                <tr key={assignment.id} className="text-foreground">
                  <td className="px-5 py-3">{assignment.academicYear.label}</td>
                  <td className="px-5 py-3">
                    {assignment.class.name} · {assignment.class.level}
                  </td>
                  <td className="px-5 py-3">{assignment.subject.name}</td>
                  <td className="px-5 py-3">{assignment._count.courses}</td>
                  <td className="px-5 py-3">{assignment._count.grades}</td>
                </tr>
              ))}
              {teacher.teacherClassSubjects.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-muted-foreground"
                  >
                    No teaching assignments yet.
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
