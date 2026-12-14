import { auth } from "@/auth";
import { Role, UserStatus } from "@/lib/generated/prisma/client";
import { generateIdentityCode } from "@/lib/identity-code";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const { id } = await params;
  if (session.user.id === id) {
    return NextResponse.json(
      { message: "You cannot change your own role or status." },
      { status: 400 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const role = typeof body.role === "string" ? body.role : undefined;
    const status = typeof body.status === "string" ? body.status : undefined;

    if (role && !Object.values(Role).includes(role as Role)) {
      return NextResponse.json({ message: "Invalid role." }, { status: 400 });
    }
    if (status && !Object.values(UserStatus).includes(status as UserStatus)) {
      return NextResponse.json({ message: "Invalid status." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: { teacher: true, student: true },
    });
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    if (role === Role.ADMIN && user.role === Role.ADMIN) {
      return NextResponse.json(
        { message: "User is already an administrator." },
        { status: 400 },
      );
    }

    if (role === Role.TEACHER && !user.teacher) {
      const firstName = user.student?.firstName ?? "Imported";
      const lastName = user.student?.lastName ?? "Teacher";
      await prisma.teacher.create({
        data: {
          userId: user.id,
          firstName,
          lastName,
          teacherCode: generateIdentityCode("TCH"),
        },
      });
    }

    if (role === Role.STUDENT && !user.student) {
      return NextResponse.json(
        { message: "This user does not have a student profile." },
        { status: 400 },
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(role ? { role: role as Role } : {}),
        ...(status ? { status: status as UserStatus } : {}),
      },
      include: {
        teacher: { select: { firstName: true, lastName: true, phone: true } },
        student: {
          select: {
            firstName: true,
            lastName: true,
            studentCode: true,
            class: { select: { name: true } },
          },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to update user:", error);
    return NextResponse.json(
      { message: "Unable to update user." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const { id } = await params;
  if (session.user.id === id) {
    return NextResponse.json(
      { message: "You cannot delete your own account." },
      { status: 400 },
    );
  }

  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }
    if (user.role === Role.ADMIN) {
      return NextResponse.json(
        { message: "Administrator accounts cannot be deleted from this page." },
        { status: 400 },
      );
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ message: "User deleted successfully." });
  } catch (error) {
    console.error("Failed to delete user:", error);
    return NextResponse.json(
      { message: "Unable to delete user." },
      { status: 500 },
    );
  }
}
