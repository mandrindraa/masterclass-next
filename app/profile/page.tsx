import { auth } from "@/auth";
import { DashboardHeader } from "@/components/dashboard/header";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm, type ProfileData } from "./profile-form";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      teacher: {
        select: {
          firstName: true,
          lastName: true,
          teacherCode: true,
          phone: true,
          validatedAt: true,
        },
      },
      student: {
        select: {
          firstName: true,
          lastName: true,
          birthDate: true,
          studentCode: true,
          class: { select: { name: true, level: true } },
          academicYear: { select: { label: true } },
        },
      },
    },
  });

  if (!user) redirect("/login");

  const role = user.role;
  const profile: ProfileData = {
    id: user.id,
    email: user.email,
    role,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
    teacher: user.teacher
      ? {
          ...user.teacher,
          validatedAt: user.teacher.validatedAt?.toISOString() ?? null,
        }
      : null,
    student: user.student
      ? {
          ...user.student,
          birthDate: user.student.birthDate
            ? user.student.birthDate.toISOString().slice(0, 10)
            : null,
        }
      : null,
  };

  const dashboardPath =
    role === "ADMIN"
      ? "/dashboard/admin"
      : role === "TEACHER"
        ? "/dashboard/teacher"
        : "/dashboard/student";

  return (
    <div className="min-h-dvh bg-background">
      <DashboardHeader
        userEmail={profile.email}
        role={profile.role}
        links={[]}
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6 md:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-muted-foreground mb-1 text-sm">
              Account settings
            </p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              My profile
            </h1>
          </div>
          <Link
            href={dashboardPath}
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft />
            Dashboard
          </Link>
        </div>
        <ProfileForm profile={profile} />
      </main>
    </div>
  );
}
