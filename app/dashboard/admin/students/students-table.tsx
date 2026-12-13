"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Eye, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Student } from "./types";

interface StudentsTableProps {
  students: Student[];
  loading: boolean;
  onDelete: (student: Student) => void;
}

export function StudentsTable({
  students,
  loading,
  onDelete,
}: StudentsTableProps) {
  const router = useRouter();

  return (
    <Card className="bg-card border-border overflow-hidden">
      {loading ? (
        <div className="p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-2" />
          <p className="text-muted-foreground">Loading students...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground">
          No students found. Create one to get started.
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-card">
              <TableHead className="text-foreground">Name</TableHead>
              <TableHead className="text-foreground">Student Code</TableHead>
              <TableHead className="text-foreground">Email</TableHead>
              <TableHead className="text-foreground">Class</TableHead>
              <TableHead className="text-foreground">Academic Year</TableHead>
              <TableHead className="text-foreground">Gender</TableHead>
              <TableHead className="text-foreground text-right">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.map((student) => (
              <TableRow
                key={student.id}
                className="border-border hover:bg-muted cursor-pointer"
                onClick={() =>
                  router.push(`/dashboard/admin/students/${student.id}`)
                }
              >
                <TableCell className="text-foreground font-medium">
                  {student.firstName} {student.lastName}
                </TableCell>
                <TableCell className="text-foreground">
                  {student.studentCode}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {student.user.email}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {student.class.name}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {student.academicYear.label}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {student.gender === "MALE" ? "Male" : "Female"}
                </TableCell>
                <TableCell className="text-right">
                  <div
                    className="flex justify-end gap-2"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        router.push(`/dashboard/admin/students/${student.id}`)
                      }
                      title="View student profile"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDelete(student)}
                      title="Delete student"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
