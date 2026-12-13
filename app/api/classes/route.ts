/**
 * app/api/classes/route.ts
 * Classes CRUD endpoints
 */

import { auth } from "@/auth";
import { Prisma, Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session || session.user?.role !== Role.ADMIN) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const academicYearId = searchParams.get("academicYearId");

    const whereClause: Prisma.ClassWhereInput = {};
    if (academicYearId) whereClause.academicYearId = academicYearId;

    const classes = await prisma.class.findMany({
      where: whereClause,
      include: {
        academicYear: {
          select: {
            id: true,
            label: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json(classes);
  } catch (error) {
    console.error("Failed to fetch classes:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session || session.user?.role !== Role.ADMIN) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const { name, level, academicYearId } = body as {
      name?: string;
      level?: string;
      academicYearId?: string;
    };

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof level !== "string" ||
      !level.trim() ||
      typeof academicYearId !== "string" ||
      !academicYearId
    ) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 },
      );
    }

    const academicYear = await prisma.academicYear.findUnique({
      where: { id: academicYearId },
    });

    if (!academicYear) {
      return NextResponse.json(
        { message: "Academic year not found" },
        { status: 404 },
      );
    }

    const newClass = await prisma.class.create({
      data: {
        name: name.trim(),
        level: level.trim(),
        academicYearId,
      },
      include: {
        academicYear: {
          select: {
            id: true,
            label: true,
          },
        },
      },
    });

    return NextResponse.json(newClass, { status: 201 });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          message:
            "A class with this name already exists for this academic year",
        },
        { status: 409 },
      );
    }

    console.error("Failed to create class:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
