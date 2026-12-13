import { auth } from "@/auth";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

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

  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...user,
    createdAt: user.createdAt.toISOString(),
    student: user.student
      ? {
          ...user.student,
          birthDate: user.student.birthDate
            ? user.student.birthDate.toISOString().slice(0, 10)
            : null,
        }
      : null,
  });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!validateEmail(email)) {
    return NextResponse.json(
      { message: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const firstName =
    typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName =
    typeof body.lastName === "string" ? body.lastName.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const birthDateText =
    typeof body.birthDate === "string" ? body.birthDate.trim() : "";
  const currentPassword =
    typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword =
    typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { teacher: true, student: true },
  });
  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  if (email !== user.email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== user.id) {
      return NextResponse.json(
        { message: "This email address is already in use." },
        { status: 409 },
      );
    }
  }

  if (user.role !== Role.ADMIN && (!firstName || !lastName)) {
    return NextResponse.json(
      { message: "First name and last name are required." },
      { status: 400 },
    );
  }
  if (firstName.length > 100 || lastName.length > 100) {
    return NextResponse.json(
      { message: "Names must be 100 characters or fewer." },
      { status: 400 },
    );
  }
  if (phone.length > 30) {
    return NextResponse.json(
      { message: "Phone number must be 30 characters or fewer." },
      { status: 400 },
    );
  }

  let birthDate: Date | null = null;
  if (user.role === Role.STUDENT && birthDateText) {
    const parsed = new Date(`${birthDateText}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(birthDateText) ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== birthDateText
    ) {
      return NextResponse.json(
        { message: "Birth date must use YYYY-MM-DD." },
        { status: 400 },
      );
    }
    birthDate = parsed;
  }

  let passwordHash: string | undefined;
  if (newPassword || confirmPassword || currentPassword) {
    if (!currentPassword) {
      return NextResponse.json(
        { message: "Enter your current password to change it." },
        { status: 400 },
      );
    }
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return NextResponse.json(
        { message: "Current password is incorrect." },
        { status: 400 },
      );
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { message: "New password must be at least 8 characters." },
        { status: 400 },
      );
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { message: "Password confirmation does not match." },
        { status: 400 },
      );
    }
    passwordHash = await bcrypt.hash(newPassword, 12);
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { email, ...(passwordHash ? { passwordHash } : {}) },
    });

    if (user.role === Role.TEACHER && user.teacher) {
      await tx.teacher.update({
        where: { id: user.teacher.id },
        data: { firstName, lastName, phone: phone || null },
      });
    } else if (user.role === Role.STUDENT && user.student) {
      await tx.student.update({
        where: { id: user.student.id },
        data: { firstName, lastName, birthDate },
      });
    }
  });

  return NextResponse.json({ message: "Profile updated successfully." });
}
