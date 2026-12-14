// app/dashboard/admin/teachers/teacher-table.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Eye } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { rejectTeacher, validateTeacher } from "./actions";

type TeacherRow = {
  id: string;
  firstName: string;
  lastName: string;
  teacherCode: string;
  user: { email: string; status: string };
};

export function TeacherTable({
  pendingTeachers,
  otherTeachers,
}: {
  pendingTeachers: TeacherRow[];
  otherTeachers: TeacherRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const matchesSearch = (teacher: TeacherRow) =>
    `${teacher.firstName} ${teacher.lastName} ${teacher.user.email}``${teacher.firstName} ${teacher.lastName} ${teacher.teacherCode} ${teacher.user.email}``${teacher.firstName} ${teacher.lastName} ${teacher.teacherCode} ${teacher.user.email}``${teacher.firstName} ${teacher.lastName} ${teacher.teacherCode} ${teacher.user.email}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

  const filteredPendingTeachers = pendingTeachers.filter(matchesSearch);
  const filteredOtherTeachers = otherTeachers.filter(matchesSearch);

  const renderRow = (t: TeacherRow) => (
    <TableRow
      key={t.id}
      className="border-border hover:bg-muted cursor-pointer"
      onClick={() => router.push(`/dashboard/admin/teachers/${t.id}`)}
    >
      <TableCell className="text-foreground font-medium">
        {t.firstName} {t.lastName}
      </TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">
        {t.teacherCode}
      </TableCell>
      <TableCell className="text-muted-foreground">{t.user.email}</TableCell>
      <TableCell className="text-muted-foreground capitalize">
        {t.user.status.toLowerCase()}
      </TableCell>
      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/dashboard/admin/teachers/${t.id}`)}
            title="View teacher profile"
          >
            <Eye className="h-4 w-4" />
          </Button>
          {t.user.status === "PENDING" && (
            <>
              <Button
                size="sm"
                disabled={isPending}
                onClick={() => startTransition(() => validateTeacher(t.id))}
              >
                Validate
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => startTransition(() => rejectTeacher(t.id))}
              >
                Reject
              </Button>
            </>
          )}
        </div>
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-muted-foreground mb-2">
          Waiting for validation ({pendingTeachers.length})
        </h2>
        <Card className="bg-card border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="text-foreground">Name</TableHead>
                <TableHead className="text-foreground">QR Code</TableHead>
                <TableHead className="text-foreground">Email</TableHead>
                <TableHead className="text-foreground">Status</TableHead>
                <TableHead className="text-foreground text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPendingTeachers.length > 0 ? (
                filteredPendingTeachers.map(renderRow)
              ) : (
                <TableRow className="border-border">
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground py-6"
                  >
                    No teacher pending for validation
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-foreground mb-2">
          All teachers
        </h2>
        <Card className="bg-card border-border overflow-hidden">
          <div className="p-4">
            <Input
              placeholder="Search teachers..."
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="text-foreground">Name</TableHead>
                <TableHead className="text-foreground">QR Code</TableHead>
                <TableHead className="text-foreground">Email</TableHead>
                <TableHead className="text-foreground">Status</TableHead>
                <TableHead className="text-foreground text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOtherTeachers.length > 0 ? (
                filteredOtherTeachers.map(renderRow)
              ) : (
                <TableRow className="border-border">
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground py-6"
                  >
                    No teachers found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
