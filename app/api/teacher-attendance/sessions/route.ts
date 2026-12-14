import { auth } from "@/auth";
import { AttendanceSlot, Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json();
  const { date, slot } = body as { date?: string; slot?: AttendanceSlot };
  if (!date || !slot) {
    return NextResponse.json(
      { message: "Date and slot are required" },
      { status: 400 },
    );
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (
    Number.isNaN(parsedDate.getTime()) ||
    !Object.values(AttendanceSlot).includes(slot)
  ) {
    return NextResponse.json(
      { message: "Invalid date or slot" },
      { status: 400 },
    );
  }

  try {
    const attendanceSession = await prisma.teacherAttendanceSession.create({
      data: { date: parsedDate, slot, recordedBy: session.user.id },
    });
    return NextResponse.json(attendanceSession, { status: 201 });
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const existing = await prisma.teacherAttendanceSession.findUnique({
        where: { date_slot: { date: parsedDate, slot } },
        select: { id: true },
      });
      return NextResponse.json(
        {
          message:
            "A teacher attendance session already exists for this date and slot",
          existingSessionId: existing?.id ?? null,
        },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
