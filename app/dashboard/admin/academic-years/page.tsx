"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NavTitle } from "@/components/ui/nav-title";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertCircle,
  CalendarRange,
  Loader2,
  Pencil,
  Plus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CreateAcademicYearDialog } from "./create-academic-year-dialog";

interface AcademicPeriod {
  id: string;
  number: number;
  label: string;
  startDate: string;
  endDate: string;
}

interface AcademicYear {
  id: string;
  label: string;
  periodType: "BIMESTER" | "TRIMESTER";
  periodCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  periods?: AcademicPeriod[];
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export default function AcademicYearsPage() {
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [yearToEnd, setYearToEnd] = useState<AcademicYear | null>(null);
  const [yearToEdit, setYearToEdit] = useState<AcademicYear | null>(null);
  const [periodDrafts, setPeriodDrafts] = useState<AcademicPeriod[]>([]);

  const [label, setLabel] = useState("");
  const [periodType, setPeriodType] = useState<"BIMESTER" | "TRIMESTER">(
    "TRIMESTER",
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(true);

  async function loadYears() {
    try {
      setLoading(true);
      setError("");
      const response = await fetch("/api/academic-years");
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message ?? "Unable to load academic years.");
      setYears(Array.isArray(data) ? data : []);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load academic years.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialYears() {
      try {
        const response = await fetch("/api/academic-years");
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message ?? "Unable to load academic years.");
        }
        if (!cancelled) setYears(Array.isArray(data) ? data : []);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load academic years.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadInitialYears();
    return () => {
      cancelled = true;
    };
  }, []);

  function resetForm() {
    setLabel("");
    setPeriodType("TRIMESTER");
    setStartDate("");
    setEndDate("");
    setIsActive(!years.some((year) => year.isActive));
  }

  function openCreate() {
    setError("");
    resetForm();
    setCreateOpen(true);
  }

  function closeCreate(open: boolean) {
    setCreateOpen(open);
    if (!open) setError("");
  }

  async function createYear(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/academic-years", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          periodType,
          startDate,
          endDate,
          isActive,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message ?? "Unable to create academic year.");

      setSuccess(`Academic year ${data.label} created successfully.`);
      setCreateOpen(false);
      await loadYears();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to create academic year.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(year: AcademicYear, active: boolean) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/academic-years", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: year.id, isActive: active }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message ?? "Unable to update academic year.");

      setSuccess(
        active
          ? `Academic year ${year.label} is now active.`
          : `Academic year ${year.label} has ended.`,
      );
      setYearToEnd(null);
      await loadYears();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to update academic year.",
      );
    } finally {
      setSaving(false);
    }
  }

  function openPeriodEditor(year: AcademicYear) {
    setError("");
    setYearToEdit(year);
    setPeriodDrafts(
      (year.periods ?? []).map((period) => ({
        ...period,
        startDate: period.startDate.slice(0, 10),
        endDate: period.endDate.slice(0, 10),
      })),
    );
  }

  function updatePeriodDraft(
    id: string,
    field: "label" | "startDate" | "endDate",
    value: string,
  ) {
    setPeriodDrafts((current) =>
      current.map((period) =>
        period.id === id ? { ...period, [field]: value } : period,
      ),
    );
  }

  async function savePeriods() {
    if (!yearToEdit) return;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/academic-years", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: yearToEdit.id, periods: periodDrafts }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message ?? "Unable to update periods.");

      setSuccess(`Periods for ${yearToEdit.label} updated successfully.`);
      setYearToEdit(null);
      setPeriodDrafts([]);
      await loadYears();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to update periods.",
      );
    } finally {
      setSaving(false);
    }
  }

  const activeYear = years.find((year) => year.isActive);

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <NavTitle
          h1="Academic Years"
          h2="Create, activate, and end school years"
        />
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" aria-hidden="true" />
          Create Academic Year
        </Button>
      </div>

      {error && !createOpen && (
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

      {activeYear ? (
        <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <CalendarRange className="size-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">
              Active academic year
            </p>
            <p className="font-semibold">{activeYear.label}</p>
          </div>
          <span className="ml-auto rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
            Active
          </span>
        </div>
      ) : (
        !loading && (
          <Alert>
            <AlertDescription>
              No academic year is active. Activate or create a year to continue
              school operations.
            </AlertDescription>
          </Alert>
        )
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Structure</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  Loading academic years...
                </TableCell>
              </TableRow>
            ) : years.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  No academic years yet.
                </TableCell>
              </TableRow>
            ) : (
              years.map((year) => (
                <TableRow key={year.id}>
                  <TableCell className="font-medium">{year.label}</TableCell>
                  <TableCell>
                    {formatDate(year.startDate)} – {formatDate(year.endDate)}
                  </TableCell>
                  <TableCell>
                    {year.periodCount}{" "}
                    {year.periodType === "BIMESTER"
                      ? "bimesters"
                      : "trimesters"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        year.isActive
                          ? "rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success"
                          : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                      }
                    >
                      {year.isActive ? "Active" : "Ended"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {year.isActive ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={saving}
                          onClick={() => setYearToEnd(year)}
                        >
                          End Year
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={saving}
                          onClick={() => void updateStatus(year, true)}
                        >
                          {saving && (
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          Activate
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openPeriodEditor(year)}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit Periods
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <CreateAcademicYearDialog
        open={createOpen}
        saving={saving}
        error={error}
        label={label}
        periodType={periodType}
        startDate={startDate}
        endDate={endDate}
        isActive={isActive}
        onOpenChange={closeCreate}
        onLabelChange={setLabel}
        onPeriodTypeChange={setPeriodType}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onActiveChange={setIsActive}
        onSubmit={createYear}
      />

      <Dialog
        open={yearToEnd !== null}
        onOpenChange={(open) => !open && setYearToEnd(null)}
      >
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>End academic year</DialogTitle>
            <DialogDescription>
              End {yearToEnd?.label}? School operations will have no active
              academic year until another is activated.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setYearToEnd(null)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={saving || !yearToEnd}
              onClick={() => yearToEnd && void updateStatus(yearToEnd, false)}
            >
              {saving && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              End Year
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={yearToEdit !== null}
        onOpenChange={(open) => {
          if (!open) {
            setYearToEdit(null);
            setPeriodDrafts([]);
          }
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto bg-card sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Year</DialogTitle>
            <DialogDescription>
              Update labels and dates for {yearToEdit?.label}. Period dates must
              remain within the academic year and not overlap.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {periodDrafts.map((period) => (
              <div
                key={period.id}
                className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr]"
              >
                <div className="space-y-1">
                  <Label htmlFor={`period-label-${period.id}`}>Label</Label>
                  <Input
                    id={`period-label-${period.id}`}
                    value={period.label}
                    maxLength={80}
                    onChange={(event) =>
                      updatePeriodDraft(period.id, "label", event.target.value)
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`period-start-${period.id}`}>Start</Label>
                  <Input
                    id={`period-start-${period.id}`}
                    type="date"
                    value={period.startDate}
                    onChange={(event) =>
                      updatePeriodDraft(
                        period.id,
                        "startDate",
                        event.target.value,
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`period-end-${period.id}`}>End</Label>
                  <Input
                    id={`period-end-${period.id}`}
                    type="date"
                    value={period.endDate}
                    onChange={(event) =>
                      updatePeriodDraft(
                        period.id,
                        "endDate",
                        event.target.value,
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                setYearToEdit(null);
                setPeriodDrafts([]);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saving || periodDrafts.length === 0}
              onClick={() => void savePeriods()}
            >
              {saving && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              Save Periods
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
