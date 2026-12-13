// app/dashboard/admin/teachers/page.tsx
import { auth } from "@/auth";
import { NavTitle } from "@/components/ui/nav-title";
import { PaginationComponent } from "@/components/ui/pagination";
import { PAGE_SIZE } from "@/constants";
import { Role, UserStatus } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { TeacherTable } from "./teacher-table";

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) {
    redirect("/dashboard");
  }

  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const teacherInclude = {
    user: { select: { email: true, status: true, createdAt: true } },
    validator: { select: { email: true } },
  } as const;

  const [pendingTeachers, otherTeachers, totalOthers] = await Promise.all([
    prisma.teacher.findMany({
      where: { user: { status: UserStatus.PENDING } },
      include: teacherInclude,
      orderBy: { user: { createdAt: "desc" } },
    }),
    prisma.teacher.findMany({
      where: { user: { status: { not: UserStatus.PENDING } } },
      include: teacherInclude,
      orderBy: { user: { createdAt: "desc" } },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.teacher.count({
      where: { user: { status: { not: UserStatus.PENDING } } },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalOthers / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <NavTitle h1="Teachers" h2="Manage and validate teacher accounts" />

      <TeacherTable
        pendingTeachers={pendingTeachers}
        otherTeachers={otherTeachers}
      />

      <PaginationComponent
        page={page}
        totalPages={totalPages}
        basePath="/dashboard/admin/teachers"
      />
    </div>
  );
}
