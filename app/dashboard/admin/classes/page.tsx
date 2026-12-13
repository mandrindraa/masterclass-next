"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NavTitle } from "@/components/ui/nav-title";
import { AlertCircle, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { ClassesGrid } from "./classes-grid";
import { CreateClassDialog } from "./create-class-dialog";
import type { AcademicYearOption, SchoolClass } from "./types";

export default function ClassesPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearOption[]>([]);
  const [name, setName] = useState("");
  const [level, setLevel] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [classesResponse, yearsResponse] = await Promise.all([
          fetch("/api/classes"),
          fetch("/api/academic-years"),
        ]);
        if (!classesResponse.ok || !yearsResponse.ok) {
          throw new Error("Unable to load classes and academic years.");
        }

        const [classData, yearData]: [SchoolClass[], AcademicYearOption[]] =
          await Promise.all([classesResponse.json(), yearsResponse.json()]);
        if (!cancelled) {
          setClasses(classData);
          setAcademicYears(yearData);
          setAcademicYearId(
            yearData.find((year) => year.isActive)?.id ?? yearData[0]?.id ?? "",
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load classes.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  async function createClass(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      const response = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          level: level.trim(),
          academicYearId,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message ?? "Unable to create class.");
      }

      setClasses((current) =>
        [...current, data as SchoolClass].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );
      setSuccess(`${name.trim()} created successfully.`);
      setName("");
      setLevel("");
      setIsCreateOpen(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to create class.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleCreateOpenChange(open: boolean) {
    setIsCreateOpen(open);
    if (!open) setError("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <NavTitle h1="Classes" h2="Manage school classes" />
        <Button
          type="button"
          disabled={academicYears.length === 0}
          onClick={() => {
            setError("");
            setIsCreateOpen(true);
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          Create Class
        </Button>
      </div>

      {error && !isCreateOpen && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <ClassesGrid
        classes={classes}
        academicYearCount={academicYears.length}
        loading={isLoading}
      />

      <CreateClassDialog
        open={isCreateOpen}
        onOpenChange={handleCreateOpenChange}
        name={name}
        level={level}
        academicYearId={academicYearId}
        academicYears={academicYears}
        error={error}
        saving={isSaving}
        onNameChange={setName}
        onLevelChange={setLevel}
        onAcademicYearChange={setAcademicYearId}
        onSubmit={createClass}
      />
    </div>
  );
}
