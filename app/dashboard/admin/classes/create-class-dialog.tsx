import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, Loader2 } from "lucide-react";
import type { AcademicYearOption } from "./types";

interface CreateClassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  level: string;
  academicYearId: string;
  academicYears: AcademicYearOption[];
  error: string;
  saving: boolean;
  onNameChange: (value: string) => void;
  onLevelChange: (value: string) => void;
  onAcademicYearChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export function CreateClassDialog({
  open,
  onOpenChange,
  name,
  level,
  academicYearId,
  academicYears,
  error,
  saving,
  onNameChange,
  onLevelChange,
  onAcademicYearChange,
  onSubmit,
}: CreateClassDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card">
        <DialogHeader>
          <DialogTitle>Create class</DialogTitle>
          <DialogDescription>
            Add a class to an academic year.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="class-name">Class name</Label>
            <Input
              id="class-name"
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="Terminale A"
              autoComplete="off"
              required
              maxLength={80}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="class-level">Level</Label>
            <Input
              id="class-level"
              value={level}
              onChange={(event) => onLevelChange(event.target.value)}
              placeholder="Terminale"
              autoComplete="off"
              required
              maxLength={80}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="class-academic-year">Academic year</Label>
            <select
              id="class-academic-year"
              value={academicYearId}
              onChange={(event) => onAcademicYearChange(event.target.value)}
              required
              className="h-11 w-full rounded-lg border border-input bg-muted px-3 text-base text-foreground md:text-sm"
            >
              {academicYears.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                  {year.isActive ? " (Active)" : ""}
                </option>
              ))}
            </select>
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !academicYearId}>
              {saving && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              Create Class
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
