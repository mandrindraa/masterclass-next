import { auth } from "@/auth";
import { Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const { id } = await params;
  const record = await prisma.attendanceRecord.findFirst({
    where: { studentId: id, leftAt: null },
    include: { attendanceSession: true },
    orderBy: [{ attendanceSession: { date: "desc" } }, { scannedAt: "desc" }],
  });

  if (!record) {
    return NextResponse.json(
      { message: "No active attendance record found for this student" },
      { status: 404 },
    );
  }

  const updated = await prisma.attendanceRecord.update({
    where: { id: record.id },
    data: { leftAt: new Date(), leftRecordedBy: session.user.id },
  });

  return NextResponse.json(updated);
}
