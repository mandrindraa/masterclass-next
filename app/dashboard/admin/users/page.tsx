import { Card } from "@/components/ui/card";
import { NavTitle } from "@/components/ui/nav-title";
import { PaginationComponent } from "@/components/ui/pagination";
import { PAGE_SIZE } from "@/constants";
import { Role } from "@/lib/generated/prisma/enums";
import prisma from "@/lib/prisma";
import {
  ShieldCheck,
  UserCheck,
  UserCog,
  Users as UsersIcon,
} from "lucide-react";
import { UserManagement, type ManagedUser } from "./user-management";

export default async function Users({
  searchParams,
}: {
  readonly searchParams: Promise<{
    page?: string;
    q?: string;
    role?: string;
    status?: string;
  }>;
}) {
  const { page: pageParam, q, role, status } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const roleFilter = Object.values(Role).includes(role as Role)
    ? (role as Role)
    : undefined;
  const statusFilter = ["PENDING", "ACTIVE", "SUSPENDED"].includes(status ?? "")
    ? (status as "PENDING" | "ACTIVE" | "SUSPENDED")
    : undefined;
  const search = q?.trim() ?? "";

  const where = {
    role: { not: Role.ADMIN, ...(roleFilter ? { equals: roleFilter } : {}) },
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(search
      ? {
          OR: [
            { email: { contains: search, mode: "insensitive" as const } },
            {
              teacher: {
                OR: [
                  {
                    firstName: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    lastName: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                ],
              },
            },
            {
              student: {
                OR: [
                  {
                    firstName: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    lastName: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    studentCode: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                ],
              },
            },
          ],
        }
      : {}),
  };

  const [counts, totalUsers, totalActive, totalPending, totalSuspended, users] =
    await Promise.all([
      prisma.user.count({
        where: roleFilter ? { ...where, role: roleFilter } : where,
      }),
      prisma.user.count({ where: { role: { not: Role.ADMIN } } }),
      prisma.user.count({
        where: { status: "ACTIVE", role: { not: Role.ADMIN } },
      }),
      prisma.user.count({
        where: { status: "PENDING", role: { not: Role.ADMIN } },
      }),
      prisma.user.count({
        where: { status: "SUSPENDED", role: { not: Role.ADMIN } },
      }),
      prisma.user.findMany({
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        where: roleFilter ? { ...where, role: roleFilter } : where,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          teacher: { select: { firstName: true, lastName: true } },
          student: {
            select: {
              firstName: true,
              lastName: true,
              studentCode: true,
              class: { select: { name: true } },
            },
          },
        },
      }),
    ]);

  const totalPages = Math.max(1, Math.ceil(counts / PAGE_SIZE));
  const managedUsers: ManagedUser[] = users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
  }));

  const hasFilters = Boolean(search || roleFilter || statusFilter);
  const summary = [
    {
      label: hasFilters ? "Matching users" : "Managed users",
      value: hasFilters ? counts : totalUsers,
      icon: UsersIcon,
    },
    { label: "Active", value: totalActive, icon: UserCheck },
    { label: "Pending", value: totalPending, icon: UserCog },
    { label: "Suspended", value: totalSuspended, icon: ShieldCheck },
  ];

  const filterParams = new URLSearchParams();
  if (q) filterParams.set("q", q);
  if (role) filterParams.set("role", role);
  if (status) filterParams.set("status", status);

  return (
    <div className="space-y-6">
      <NavTitle
        h1="User management"
        h2="Manage roles, statuses, and imported accounts"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                    {item.value}
                  </p>
                </div>
                <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <UserManagement users={managedUsers} />

      <PaginationComponent
        basePath={`/dashboard/admin/users${filterParams.size ? `?${filterParams}` : ""}`}
        page={page}
        totalPages={totalPages}
      />
    </div>
  );
}
