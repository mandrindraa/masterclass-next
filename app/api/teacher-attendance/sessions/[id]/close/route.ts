import { auth } from "@/auth";
import { AttendanceStatus, Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const { id } = await params;
  const attendanceSession = await prisma.teacherAttendanceSession.findUnique({
    where: { id },
    include: { records: true },
  });
  if (!attendanceSession)
    return NextResponse.json({ message: "Session not found" }, { status: 404 });
  if (attendanceSession.isClosed)
    return NextResponse.json(
      { message: "Session already closed" },
      { status: 409 },
    );

  const missingTeachers = await prisma.teacher.findMany({
    where: {
      id: {
        notIn: attendanceSession.records.map((record) => record.teacherId),
      },
    },
  });

  await prisma.$transaction(async (transaction) => {
    await transaction.teacherAttendanceRecord.createMany({
      data: missingTeachers.map((teacher) => ({
        attendanceSessionId: id,
        teacherId: teacher.id,
        status: AttendanceStatus.ABSENT,
      })),
    });
    await transaction.teacherAttendanceSession.update({
      where: { id },
      data: { isClosed: true },
    });
  });

  return NextResponse.json({ message: "Teacher attendance session closed" });
}
