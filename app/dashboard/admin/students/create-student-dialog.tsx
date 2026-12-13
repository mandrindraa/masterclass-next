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
import { AlertCircle } from "lucide-react";
import type {
    AcademicYearOption,
    ClassOption,
    CreateStudentForm,
} from "./types";

interface CreateStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  step: 1 | 2;
  onStepChange: (step: 1 | 2) => void;
  formData: CreateStudentForm;
  onFormChange: (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  classes: ClassOption[];
  academicYears: AcademicYearOption[];
  error: string;
  onClearError: () => void;
  onSubmit: (event: React.SubmitEvent) => void;
}

export function CreateStudentDialog({
  open,
  onOpenChange,
  step,
  onStepChange,
  formData,
  onFormChange,
  classes,
  academicYears,
  error,
  onClearError,
  onSubmit,
}: CreateStudentDialogProps) {
  const filteredClasses = classes.filter(
    (schoolClass) => schoolClass.academicYearId === formData.academicYearId,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            Create New Student
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {step === 1
              ? "Step 1 of 2: Personal information"
              : "Step 2 of 2: About class"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div
            className="flex gap-2"
            role="group"
            aria-label="Student creation progress"
          >
            <div
              className={`h-1.5 flex-1 rounded-full ${step >= 1 ? "bg-primary" : "bg-muted"}`}
            />
            <div
              className={`h-1.5 flex-1 rounded-full ${step >= 2 ? "bg-primary" : "bg-muted"}`}
            />
          </div>

          {step === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-foreground">
                    First Name *
                  </Label>
                  <Input
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={onFormChange}
                    placeholder="Jean"
                    autoComplete="given-name"
                    required
                    className="bg-muted border-input text-foreground placeholder:text-muted-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-foreground">
                    Last Name *
                  </Label>
                  <Input
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={onFormChange}
                    placeholder="Rakoto"
                    autoComplete="family-name"
                    required
                    className="bg-muted border-input text-foreground placeholder:text-muted-foreground"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-foreground">
                  Email *
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={onFormChange}
                  placeholder="student@school.mg"
                  autoComplete="email"
                  required
                  className="bg-muted border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="birthDate" className="text-foreground">
                    Birth Date
                  </Label>
                  <Input
                    id="birthDate"
                    name="birthDate"
                    type="date"
                    value={formData.birthDate}
                    onChange={onFormChange}
                    autoComplete="bday"
                    className="bg-muted border-input text-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender" className="text-foreground">
                    Gender *
                  </Label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={onFormChange}
                    required
                    className="h-11 w-full rounded-lg border border-input bg-muted px-3 text-base text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="classId" className="text-foreground">
                  Class *
                </Label>
                <select
                  id="classId"
                  name="classId"
                  value={formData.classId}
                  onChange={onFormChange}
                  required
                  className="h-11 w-full rounded-lg border border-input bg-muted px-3 text-base text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
                >
                  <option value="">Select a class</option>
                  {filteredClasses.map((schoolClass) => (
                    <option key={schoolClass.id} value={schoolClass.id}>
                      {schoolClass.name} ({schoolClass.level})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="academicYearId" className="text-foreground">
                  Academic Year *
                </Label>
                <select
                  id="academicYearId"
                  name="academicYearId"
                  value={formData.academicYearId}
                  onChange={onFormChange}
                  required
                  className="h-11 w-full rounded-lg border border-input bg-muted px-3 text-base text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
                >
                  <option value="">Select academic year</option>
                  {academicYears.map((year) => (
                    <option key={year.id} value={year.id}>
                      {year.label}
                      {year.isActive ? " (Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {error && (
            <Alert
              variant="destructive"
              className="border-border bg-muted text-foreground"
            >
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            {step === 2 && (
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  onClearError();
                  onStepChange(1);
                }}
              >
                Back
              </Button>
            )}
            <Button type="submit" className="flex-1">
              {step === 1 ? "Continue" : "Create Student"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
