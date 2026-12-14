import { auth } from "@/auth";
import { AttendanceStatus, Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const { sessionId, teacherCode, action } = (await request.json()) as {
    sessionId?: string;
    teacherCode?: string;
    action?: "ARRIVAL" | "DEPARTURE";
  };

  if (!sessionId || !teacherCode?.trim() || !action) {
    return NextResponse.json(
      { message: "Session, teacher code, and action are required" },
      { status: 400 },
    );
  }

  const attendanceSession = await prisma.teacherAttendanceSession.findUnique({
    where: { id: sessionId },
  });
  if (!attendanceSession) {
    return NextResponse.json(
      { message: "Attendance session not found" },
      { status: 404 },
    );
  }
  if (attendanceSession.isClosed) {
    return NextResponse.json(
      { message: "This session is already closed" },
      { status: 409 },
    );
  }

  const teacher = await prisma.teacher.findUnique({
    where: { teacherCode: teacherCode.trim() },
  });
  if (!teacher) {
    return NextResponse.json(
      { message: "Teacher code not found" },
      { status: 404 },
    );
  }

  if (action === "ARRIVAL") {
    const record = await prisma.teacherAttendanceRecord.upsert({
      where: {
        attendanceSessionId_teacherId: {
          attendanceSessionId: sessionId,
          teacherId: teacher.id,
        },
      },
      update: { status: AttendanceStatus.PRESENT, scannedAt: new Date() },
      create: {
        attendanceSessionId: sessionId,
        teacherId: teacher.id,
        status: AttendanceStatus.PRESENT,
      },
      include: {
        teacher: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            teacherCode: true,
          },
        },
      },
    });
    return NextResponse.json(record);
  }

  const existingRecord = await prisma.teacherAttendanceRecord.findUnique({
    where: {
      attendanceSessionId_teacherId: {
        attendanceSessionId: sessionId,
        teacherId: teacher.id,
      },
    },
  });
  if (!existingRecord) {
    return NextResponse.json(
      { message: "Record teacher arrival before recording departure" },
      { status: 409 },
    );
  }
  if (existingRecord.leftAt) {
    return NextResponse.json(
      { message: "Teacher departure is already recorded for this session" },
      { status: 409 },
    );
  }

  const updatedRecord = await prisma.teacherAttendanceRecord.update({
    where: { id: existingRecord.id },
    data: { leftAt: new Date() },
    include: {
      teacher: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          teacherCode: true,
        },
      },
    },
  });

  return NextResponse.json(updatedRecord);
}
