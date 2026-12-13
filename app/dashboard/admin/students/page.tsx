"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NavTitle } from "@/components/ui/nav-title";
import { AlertCircle, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { CreateStudentDialog } from "./create-student-dialog";
import { DeleteStudentDialog } from "./delete-student-dialog";
import { StudentsTable } from "./students-table";
import type {
    AcademicYearOption,
    ClassOption,
    CreateStudentForm,
    Student,
} from "./types";

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2>(1);
  const [searchTerm, setSearchTerm] = useState("");

  // Custom delete confirmation state
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState<CreateStudentForm>({
    firstName: "",
    lastName: "",
    email: "",
    birthDate: "",
    gender: "MALE",
    classId: "",
    academicYearId: "",
  });

  // Fetch students, classes, and academic years
  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const [studentsRes, classesRes, yearsRes] = await Promise.all([
        fetch("/api/students"),
        fetch("/api/classes"),
        fetch("/api/academic-years"),
      ]);

      if (studentsRes.ok) {
        const data = await studentsRes.json();
        setStudents(Array.isArray(data) ? data : []);
      }

      if (classesRes.ok) {
        const data = await classesRes.json();
        setClasses(Array.isArray(data) ? data : []);
      }

      if (yearsRes.ok) {
        const data = await yearsRes.json();
        setAcademicYears(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to fetch data:", err);
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateStudent(e: React.SubmitEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (createStep === 1) {
      setCreateStep(2);
      return;
    }

    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.email ||
      !formData.classId ||
      !formData.academicYearId
    ) {
      setError("Please fill in all required fields");
      return;
    }

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to create student");
      }

      const newStudent = await res.json();
      setStudents([...students, newStudent]);
      setSuccess("Student created successfully!");
      setShowCreateDialog(false);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  }

  // Opens the custom confirmation modal instead of window.confirm()
  function requestDeleteStudent(student: Student) {
    setError("");
    setSuccess("");
    setStudentToDelete(student);
  }

  // Runs the actual delete once the user confirms in the modal
  async function confirmDeleteStudent() {
    if (!studentToDelete) return;
    const id = studentToDelete.id;

    setIsDeleting(true);
    setError("");

    try {
      const res = await fetch(`/api/students/${id}`, { method: "DELETE" });

      if (!res.ok) {
        let message = "Failed to delete student";
        try {
          const data = await res.json();
          message = data?.message || message;
        } catch {
          // response body wasn't JSON, keep default message
        }
        throw new Error(message);
      }

      setStudents((prev) => prev.filter((s) => s.id !== id));
      setSuccess("Student deleted successfully!");
      setStudentToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsDeleting(false);
    }
  }

  function resetForm() {
    const activeYear = academicYears.find((year) => year.isActive);
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      birthDate: "",
      gender: "MALE",
      classId: "",
      academicYearId: activeYear?.id ?? "",
    });
    setCreateStep(1);
  }

  function handleFormChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "academicYearId" ? { classId: "" } : {}),
    }));
  }

  const filteredStudents = students.filter((student) =>
    `${student.firstName} ${student.lastName} ${student.studentCode}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <NavTitle h1="Students" h2="Manage student enrollments" />
        <div className="flex justify-end">
          <Button
            onClick={() => {
              resetForm();
              setShowCreateDialog(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Student
          </Button>
        </div>
      </div>

      <CreateStudentDialog
        open={showCreateDialog}
        onOpenChange={(open) => {
          setShowCreateDialog(open);
          if (!open) {
            setCreateStep(1);
            setError("");
          }
        }}
        step={createStep}
        onStepChange={setCreateStep}
        formData={formData}
        onFormChange={handleFormChange}
        classes={classes}
        academicYears={academicYears}
        error={error}
        onClearError={() => setError("")}
        onSubmit={handleCreateStudent}
      />

      <DeleteStudentDialog
        student={studentToDelete}
        error={error}
        isDeleting={isDeleting}
        onOpenChange={(open) => {
          if (!open) setStudentToDelete(null);
        }}
        onConfirm={confirmDeleteStudent}
      />

      {success && (
        <Alert className="border-border bg-muted text-foreground">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {error && !studentToDelete && (
        <Alert
          variant="destructive"
          className="border-border bg-muted text-foreground"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div>
        <Input
          placeholder="Search students by name or code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-muted border-input text-foreground placeholder:text-muted-foreground"
        />
      </div>

      <StudentsTable
        students={filteredStudents}
        loading={loading}
        onDelete={requestDeleteStudent}
      />
    </div>
  );
}
