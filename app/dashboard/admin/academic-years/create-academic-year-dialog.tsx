"use client";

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

interface CreateAcademicYearDialogProps {
  open: boolean;
  saving: boolean;
  error: string;
  label: string;
  periodType: "BIMESTER" | "TRIMESTER";
  startDate: string;
  endDate: string;
  isActive: boolean;
  onOpenChange: (open: boolean) => void;
  onLabelChange: (value: string) => void;
  onPeriodTypeChange: (value: "BIMESTER" | "TRIMESTER") => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onActiveChange: (value: boolean) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export function CreateAcademicYearDialog({
  open,
  saving,
  error,
  label,
  periodType,
  startDate,
  endDate,
  isActive,
  onOpenChange,
  onLabelChange,
  onPeriodTypeChange,
  onStartDateChange,
  onEndDateChange,
  onActiveChange,
  onSubmit,
}: CreateAcademicYearDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card">
        <DialogHeader>
          <DialogTitle>Create academic year</DialogTitle>
          <DialogDescription>
            Set the school year dates and automatically generate its periods.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="academic-year-label">Label</Label>
            <Input
              id="academic-year-label"
              value={label}
              onChange={(event) => onLabelChange(event.target.value)}
              placeholder="2026-2027"
              required
              maxLength={40}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="academic-year-period-type">Period structure</Label>
            <select
              id="academic-year-period-type"
              value={periodType}
              onChange={(event) =>
                onPeriodTypeChange(
                  event.target.value as "BIMESTER" | "TRIMESTER",
                )
              }
              className="h-11 w-full rounded-lg border border-input bg-muted px-3 text-base text-foreground md:text-sm"
            >
              <option value="TRIMESTER">Trimester (3 periods)</option>
              <option value="BIMESTER">Bimester (2 periods)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="academic-year-start">Start date</Label>
              <Input
                id="academic-year-start"
                type="date"
                value={startDate}
                onChange={(event) => onStartDateChange(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="academic-year-end">End date</Label>
              <Input
                id="academic-year-end"
                type="date"
                value={endDate}
                onChange={(event) => onEndDateChange(event.target.value)}
                required
              />
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-lg border p-3">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => onActiveChange(event.target.checked)}
              className="mt-1 size-4"
            />
            <span>
              <span className="block font-medium">Make active immediately</span>
              <span className="block text-xs text-muted-foreground">
                This will end the currently active academic year.
              </span>
            </span>
          </label>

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
            <Button
              type="submit"
              disabled={saving || !label || !startDate || !endDate}
            >
              {saving && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              Create Academic Year
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
