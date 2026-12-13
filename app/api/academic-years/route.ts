/**
 * app/api/academic-years/route.ts
 * Academic Years CRUD endpoints
 */

import { auth } from "@/auth";
import { PeriodType, Role } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { NextResponse, type NextRequest } from "next/server";

function parseDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

function buildPeriods(periodType: PeriodType, startDate: Date, endDate: Date) {
  const count = periodType === PeriodType.BIMESTER ? 5 : 3;
  const startDay = startDate.getTime() / 86_400_000;
  const totalDays = (endDate.getTime() - startDate.getTime()) / 86_400_000 + 1;

  return Array.from({ length: count }, (_, index) => {
    const periodStart = new Date(
      (startDay + Math.floor((totalDays * index) / count)) * 86_400_000,
    );
    const periodEnd = new Date(
      (startDay + Math.floor((totalDays * (index + 1)) / count) - 1) *
        86_400_000,
    );

    return {
      number: index + 1,
      label: `${periodType === PeriodType.BIMESTER ? "Bimestre" : "Trimestre"} ${index + 1}`,
      startDate: periodStart,
      endDate: periodEnd,
    };
  });
}

export async function GET() {
  try {
    const session = await auth();

    if (!session || session.user?.role !== Role.ADMIN) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    const years = await prisma.academicYear.findMany({
      include: {
        periods: {
          orderBy: { number: "asc" },
        },
      },
      orderBy: {
        startDate: "desc",
      },
    });

    return NextResponse.json(years);
  } catch (error) {
    console.error("Failed to fetch academic years:", error);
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
    const {
      label,
      periodType,
      startDate: rawStartDate,
      endDate: rawEndDate,
    } = body as Record<string, unknown>;
    const startDate = parseDate(rawStartDate);
    const endDate = parseDate(rawEndDate);
    const normalizedLabel = typeof label === "string" ? label.trim() : "";

    if (
      !normalizedLabel ||
      normalizedLabel.length > 40 ||
      !Object.values(PeriodType).includes(periodType as PeriodType) ||
      !startDate ||
      !endDate
    ) {
      return NextResponse.json(
        {
          message: "Enter a label, period type, and valid start and end dates.",
        },
        { status: 400 },
      );
    }

    if (startDate > endDate) {
      return NextResponse.json(
        { message: "The end date must be on or after the start date." },
        { status: 400 },
      );
    }

    const existingYear = await prisma.academicYear.findFirst({
      where: { label: { equals: normalizedLabel, mode: "insensitive" } },
      select: { id: true },
    });
    if (existingYear) {
      return NextResponse.json(
        { message: "An academic year with this label already exists." },
        { status: 409 },
      );
    }

    const isActive = (body as Record<string, unknown>).isActive === true;

    const newYear = await prisma.$transaction(async (transaction) => {
      if (isActive) {
        await transaction.academicYear.updateMany({
          where: { isActive: true },
          data: { isActive: false },
        });
      }

      return transaction.academicYear.create({
        data: {
          label: normalizedLabel,
          periodType: periodType as PeriodType,
          periodCount: periodType === PeriodType.BIMESTER ? 5 : 3,
          startDate,
          endDate,
          isActive,
          periods: {
            create: buildPeriods(periodType as PeriodType, startDate, endDate),
          },
        },
      });
    });

    return NextResponse.json(newYear, { status: 201 });
  } catch (error) {
    console.error("Failed to create academic year:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();

    if (!session || session.user?.role !== Role.ADMIN) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const { id, isActive, periods } = body;

    if (typeof id !== "string") {
      return NextResponse.json(
        { message: "Academic year id is required." },
        { status: 400 },
      );
    }

    if (Array.isArray(periods)) {
      const year = await prisma.academicYear.findUnique({
        where: { id },
        include: { periods: true },
      });
      if (!year) {
        return NextResponse.json(
          { message: "Academic year not found." },
          { status: 404 },
        );
      }

      if (periods.length !== year.periodCount) {
        return NextResponse.json(
          {
            message: `The academic year must contain exactly ${year.periodCount} periods.`,
          },
          { status: 400 },
        );
      }

      const existingIds = new Set(year.periods.map((period) => period.id));
      const updates = periods.map((period) => {
        if (!period || typeof period !== "object") return null;
        const value = period as Record<string, unknown>;
        const startDate = parseDate(value.startDate);
        const endDate = parseDate(value.endDate);
        const label = typeof value.label === "string" ? value.label.trim() : "";
        if (
          typeof value.id !== "string" ||
          !existingIds.has(value.id) ||
          !label ||
          label.length > 80 ||
          !startDate ||
          !endDate
        ) {
          return null;
        }
        if (
          startDate < year.startDate ||
          endDate > year.endDate ||
          startDate > endDate
        ) {
          return null;
        }
        return { id: value.id, label, startDate, endDate };
      });

      if (updates.some((update) => update === null)) {
        return NextResponse.json(
          {
            message:
              "Enter valid period labels and dates within the academic year.",
          },
          { status: 400 },
        );
      }

      const sortedUpdates = (
        updates as Array<{
          id: string;
          label: string;
          startDate: Date;
          endDate: Date;
        }>
      ).sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
      for (let index = 1; index < sortedUpdates.length; index += 1) {
        if (
          sortedUpdates[index].startDate <= sortedUpdates[index - 1].endDate
        ) {
          return NextResponse.json(
            { message: "Academic year periods must not overlap." },
            { status: 400 },
          );
        }
      }

      await prisma.$transaction(
        sortedUpdates.map((period) =>
          prisma.period.update({
            where: { id: period.id },
            data: {
              label: period.label,
              startDate: period.startDate,
              endDate: period.endDate,
            },
          }),
        ),
      );

      return NextResponse.json(
        await prisma.academicYear.findUnique({
          where: { id },
          include: { periods: { orderBy: { number: "asc" } } },
        }),
      );
    }

    if (typeof isActive !== "boolean") {
      return NextResponse.json(
        { message: "Academic year id and active status are required." },
        { status: 400 },
      );
    }

    const year = await prisma.$transaction(async (transaction) => {
      if (isActive) {
        await transaction.academicYear.updateMany({
          where: { isActive: true, id: { not: id } },
          data: { isActive: false },
        });
      }

      return transaction.academicYear.update({
        where: { id },
        data: { isActive },
      });
    });

    return NextResponse.json(year);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { message: "Academic year not found." },
        { status: 404 },
      );
    }

    console.error("Failed to update academic year:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
