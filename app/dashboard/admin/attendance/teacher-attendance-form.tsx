"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Play, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function TeacherAttendanceForm() {
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState("MORNING");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [existingSessionId, setExistingSessionId] = useState<string | null>(
    null,
  );

  async function startSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setExistingSessionId(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/teacher-attendance/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, slot }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Unable to start teacher attendance");
        if (data.existingSessionId) {
          setExistingSessionId(data.existingSessionId);
        }
        setIsSubmitting(false);
        return;
      }
      router.push(`/dashboard/admin/attendance/teachers?sessionId=${data.id}`);
    } catch {
      setError("Unable to start teacher attendance");
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="border-border bg-card p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-md bg-primary/10 p-2 text-primary">
          <UserCheck className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-semibold text-foreground">
            Start a teacher attendance session
          </h2>
          <p className="text-sm text-muted-foreground">
            Record teacher arrival and departure independently of class
            assignments.
          </p>
        </div>
      </div>

      <form onSubmit={startSession} className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-2 text-sm text-foreground">
          Date
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
            className="h-10 w-full rounded-md border border-input bg-muted px-3 text-foreground"
          />
        </label>
        <label className="space-y-2 text-sm text-foreground">
          Slot
          <select
            value={slot}
            onChange={(event) => setSlot(event.target.value)}
            className="h-10 w-full rounded-md border border-input bg-muted px-3 text-foreground"
          >
            <option value="MORNING">Morning</option>
            <option value="AFTERNOON">Afternoon</option>
          </select>
        </label>
        <div className="flex items-end">
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Play className="mr-2 h-4 w-4" />
            )}
            Open teacher scanner
          </Button>
        </div>
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-3">
            <span>{error}</span>
            {existingSessionId && (
              <Link
                href={`/dashboard/admin/attendance/teachers?sessionId=${existingSessionId}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Open existing session
              </Link>
            )}
          </div>
        )}
      </form>
    </Card>
  );
}
