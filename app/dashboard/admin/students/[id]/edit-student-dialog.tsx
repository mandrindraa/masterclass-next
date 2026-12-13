"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Option = { id: string; name?: string; label?: string; level?: string };

export function EditStudentDialog({
  student,
  classes,
  academicYears,
}: {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    birthDate: string | null;
    gender: "MALE" | "FEMALE";
    classId: string;
    academicYearId: string;
  };
  classes: Option[];
  academicYears: Option[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    firstName: student.firstName,
    lastName: student.lastName,
    birthDate: student.birthDate ?? "",
    gender: student.gender,
    classId: student.classId,
    academicYearId: student.academicYearId,
  });

  useEffect(() => {
    if (!open) return;
    setError("");
  }, [open]);

  const filteredClasses = classes.filter(
    (schoolClass) =>
      schoolClass.name &&
      (schoolClass as Option & { academicYearId?: string }).academicYearId ===
        form.academicYearId,
  );

  async function handleSubmit(event: React.SubmitEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await fetch(`/api/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(data?.message || "Failed to update student");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update student");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Pencil className="mr-2 h-4 w-4" />
        Edit student
      </DialogTrigger>
      <DialogContent className="bg-card border-border">
        <DialogHeader>
          <DialogTitle>Edit student</DialogTitle>
          <DialogDescription>
            Update personal information and academic enrollment.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-first-name">First name *</Label>
              <Input
                id="edit-first-name"
                value={form.firstName}
                onChange={(event) =>
                  setForm({ ...form, firstName: event.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-last-name">Last name *</Label>
              <Input
                id="edit-last-name"
                value={form.lastName}
                onChange={(event) =>
                  setForm({ ...form, lastName: event.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-birth-date">Birth date</Label>
              <Input
                id="edit-birth-date"
                type="date"
                value={form.birthDate}
                onChange={(event) =>
                  setForm({ ...form, birthDate: event.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-gender">Gender *</Label>
              <select
                id="edit-gender"
                value={form.gender}
                onChange={(event) =>
                  setForm({
                    ...form,
                    gender: event.target.value as "MALE" | "FEMALE",
                  })
                }
                className="h-10 w-full rounded-md border border-input bg-muted px-3 text-sm text-foreground"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-academic-year">Academic year *</Label>
              <select
                id="edit-academic-year"
                value={form.academicYearId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    academicYearId: event.target.value,
                    classId: "",
                  })
                }
                className="h-10 w-full rounded-md border border-input bg-muted px-3 text-sm text-foreground"
              >
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-class">Class *</Label>
              <select
                id="edit-class"
                value={form.classId}
                onChange={(event) =>
                  setForm({ ...form, classId: event.target.value })
                }
                required
                className="h-10 w-full rounded-md border border-input bg-muted px-3 text-sm text-foreground"
              >
                <option value="" disabled>
                  Select a class
                </option>
                {filteredClasses.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.name} — {schoolClass.level}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
