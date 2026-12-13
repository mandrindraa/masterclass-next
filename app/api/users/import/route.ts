import { auth } from "@/auth";
import { Role, UserStatus } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { parse } from "csv-parse/sync";
import { NextResponse } from "next/server";

const csvHeaders = [
  "userId",
  "firstName",
  "lastName",
  "studentCode",
  "birthDate",
  "classId",
  "academicYearId",
  "email",
  "role",
] as const;

const maxFileSize = 1_000_000;
const maxRows = 500;

interface ImportStudentRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: Date | null;
  classId: string;
  academicYearId: string;
  role: Role;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.user?.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Choose a CSV file to import." },
        { status: 400 },
      );
    }
    if (file.size > maxFileSize) {
      return NextResponse.json(
        { message: "The CSV file must be smaller than 1 MB." },
        { status: 413 },
      );
    }

    let records: string[][];
    try {
      records = parse(await file.text(), {
        bom: true,
        skip_empty_lines: true,
        trim: true,
      }) as string[][];
    } catch {
      return NextResponse.json(
        { message: "The CSV file could not be parsed. Check its formatting." },
        { status: 400 },
      );
    }

    const headers = records.shift();
    if (
      !headers ||
      headers.length !== csvHeaders.length ||
      csvHeaders.some((header, index) => headers[index] !== header)
    ) {
      return NextResponse.json(
        {
          message:
            "The CSV columns do not match the student template. Download a fresh template and keep its header row unchanged.",
        },
        { status: 400 },
      );
    }
    if (records.length === 0) {
      return NextResponse.json(
        { message: "The CSV contains no student rows." },
        { status: 400 },
      );
    }
    if (records.length > maxRows) {
      return NextResponse.json(
        { message: `Import no more than ${maxRows} students at a time.` },
        { status: 400 },
      );
    }

    const errors: string[] = [];
    const rows: ImportStudentRow[] = [];
    const emailsInFile = new Set<string>();
    const classIds = new Set<string>();
    const academicYearIds = new Set<string>();

    records.forEach((record, index) => {
      const rowNumber = index + 2;
      if (record.length !== csvHeaders.length) {
        errors.push(`Row ${rowNumber}: expected ${csvHeaders.length} columns.`);
        return;
      }

      const values = Object.fromEntries(
        csvHeaders.map((header, columnIndex) => [header, record[columnIndex]]),
      ) as Record<(typeof csvHeaders)[number], string>;
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim();
      const email = values.email.trim().toLowerCase();
      const classId = values.classId.trim();
      const academicYearId = values.academicYearId.trim();
      const birthDateText = values.birthDate.trim();
      const roleText = values.role.trim().toUpperCase();
      const role =
        roleText === "TEACHER"
          ? Role.TEACHER
          : roleText === "ADMIN"
            ? Role.ADMIN
            : roleText === "STUDENT"
              ? Role.STUDENT
              : null;
      let birthDate: Date | null = null;

      if (!role) {
        errors.push(
          `Row ${rowNumber}: role must be STUDENT, TEACHER, or ADMIN.`,
        );
        return;
      }
      if (!firstName || !lastName || !email) {
        errors.push(
          `Row ${rowNumber}: firstName, lastName, and email are required.`,
        );
        return;
      }
      if (role === Role.STUDENT && (!classId || !academicYearId)) {
        errors.push(
          `Row ${rowNumber}: student rows require classId and academicYearId.`,
        );
        return;
      }
      if (firstName.length > 100 || lastName.length > 100) {
        errors.push(`Row ${rowNumber}: names must be 100 characters or fewer.`);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        errors.push(`Row ${rowNumber}: enter a valid email address.`);
        return;
      }
      if (emailsInFile.has(email)) {
        errors.push(`Row ${rowNumber}: email ${email} appears more than once.`);
        return;
      }
      emailsInFile.add(email);

      if (birthDateText) {
        const parsedDate = new Date(`${birthDateText}T00:00:00.000Z`);
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(birthDateText) ||
          Number.isNaN(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !== birthDateText
        ) {
          errors.push(`Row ${rowNumber}: birthDate must use YYYY-MM-DD.`);
          return;
        }
        birthDate = parsedDate;
      }

      if (role === Role.STUDENT) {
        classIds.add(classId);
        academicYearIds.add(academicYearId);
      }
      rows.push({
        rowNumber,
        firstName,
        lastName,
        email,
        birthDate,
        classId,
        academicYearId,
        role,
      });
    });

    const [classes, academicYears, existingUsers] = await Promise.all([
      prisma.class.findMany({
        where: { id: { in: [...classIds] } },
        select: { id: true, academicYearId: true },
      }),
      prisma.academicYear.findMany({
        where: { id: { in: [...academicYearIds] } },
        select: { id: true },
      }),
      prisma.user.findMany({
        where: {
          email: { in: [...emailsInFile], mode: "insensitive" },
        },
        select: { email: true },
      }),
    ]);
    const classesById = new Map(
      classes.map((schoolClass) => [schoolClass.id, schoolClass]),
    );
    const yearsById = new Set(academicYears.map((year) => year.id));
    const existingEmails = new Set(
      existingUsers.map((user) => user.email.toLowerCase()),
    );

    for (const row of rows) {
      if (row.role === Role.STUDENT) {
        const schoolClass = classesById.get(row.classId);
        if (!schoolClass) {
          errors.push(`Row ${row.rowNumber}: classId was not found.`);
        } else if (schoolClass.academicYearId !== row.academicYearId) {
          errors.push(
            `Row ${row.rowNumber}: classId does not belong to academicYearId.`,
          );
        }
        if (!yearsById.has(row.academicYearId)) {
          errors.push(`Row ${row.rowNumber}: academicYearId was not found.`);
        }
      }
      if (existingEmails.has(row.email)) {
        errors.push(
          `Row ${row.rowNumber}: email ${row.email} is already in use.`,
        );
      }
    }

    if (errors.length > 0) {
      return NextResponse.json(
        {
          message:
            "No students were imported. Fix the following rows and try again:",
          errors,
        },
        { status: 400 },
      );
    }

    const year = new Date().getFullYear();
    const latestStudent = await prisma.student.findFirst({
      where: { studentCode: { startsWith: `STU-${year}-` } },
      orderBy: { studentCode: "desc" },
      select: { studentCode: true },
    });
    const lastCodeNumber = latestStudent?.studentCode.match(/STU-\d+-(\d+)/);
    let nextCodeNumber = lastCodeNumber ? Number(lastCodeNumber[1]) + 1 : 1;

    await prisma.$transaction(async (transaction) => {
      for (const row of rows) {
        const user = await transaction.user.create({
          data: {
            email: row.email,
            passwordHash: "",
            role: row.role,
            status: UserStatus.ACTIVE,
          },
          select: { id: true },
        });

        if (row.role === Role.STUDENT) {
          const studentCode = `STU-${year}-${String(nextCodeNumber).padStart(5, "0")}`;
          nextCodeNumber += 1;
          await transaction.student.create({
            data: {
              userId: user.id,
              firstName: row.firstName,
              lastName: row.lastName,
              studentCode,
              birthDate: row.birthDate,
              classId: row.classId,
              academicYearId: row.academicYearId,
            },
          });
        } else if (row.role === Role.TEACHER) {
          await transaction.teacher.create({
            data: {
              userId: user.id,
              firstName: row.firstName,
              lastName: row.lastName,
            },
          });
        }
      }
    });

    const importedCount = rows.length;

    return NextResponse.json(
      {
        importedCount,
        users: rows.map((row) => ({ email: row.email, role: row.role })),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to import students:", error);
    return NextResponse.json(
      { message: "User import failed. No users were imported." },
      { status: 500 },
    );
  }
}
