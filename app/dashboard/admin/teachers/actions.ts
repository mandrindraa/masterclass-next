// app/dashboard/admin/teachers/actions.ts
"use server";

import { auth } from "@/auth";
import { Role, UserStatus } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function requireAdmin() {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) {
    throw new Error("Unauthorized");
  }
  return session;
}

export async function validateTeacher(teacherId: string) {
  const session = await requireAdmin();

  await prisma.teacher.update({
    where: { id: teacherId },
    data: {
      validatedAt: new Date(),
      validator: { connect: { id: session.user!.id } },
      user: { update: { status: UserStatus.ACTIVE } },
    },
  });

  revalidatePath("/dashboard/admin/teachers");
}

export async function rejectTeacher(teacherId: string) {
  await requireAdmin();

  await prisma.teacher.update({
    where: { id: teacherId },
    data: {
      user: { update: { status: UserStatus.SUSPENDED } },
    },
  });

  revalidatePath("/dashboard/admin/teachers");
}
