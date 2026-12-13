import { Card } from "@/components/ui/card";
import { Loader2, Users } from "lucide-react";
import type { SchoolClass } from "./types";

interface ClassesGridProps {
  classes: SchoolClass[];
  academicYearCount: number;
  loading: boolean;
}

export function ClassesGrid({
  classes,
  academicYearCount,
  loading,
}: ClassesGridProps) {
  if (academicYearCount === 0 && !loading) {
    return (
      <Card className="items-center gap-2 p-6 text-center">
        <p className="font-medium text-foreground">
          Create an academic year first
        </p>
        <p className="text-sm text-muted-foreground">
          Every class must belong to an academic year before it can be created.
        </p>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Loading classes
      </div>
    );
  }

  if (classes.length === 0) {
    return (
      <Card className="items-center gap-2 p-8 text-center">
        <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Users className="size-5" aria-hidden="true" />
        </div>
        <p className="font-medium text-foreground">No classes yet</p>
        <p className="text-sm text-muted-foreground">
          Create the first class to start enrolling students.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {classes.map((schoolClass) => (
        <Card key={schoolClass.id} className="gap-2 p-4">
          <h2 className="font-semibold text-foreground">{schoolClass.name}</h2>
          <p className="text-sm text-muted-foreground">
            {schoolClass.level} <span aria-hidden="true">·</span>{" "}
            {schoolClass.academicYear.label}
          </p>
        </Card>
      ))}
    </div>
  );
}
