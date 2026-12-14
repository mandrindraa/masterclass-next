"use client";

import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function RecordDepartureButton({
  studentId,
  leftAt,
  hasActiveRecord = true,
}: {
  studentId: string;
  leftAt: string | Date | null;
  hasActiveRecord?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function recordDeparture() {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/students/${studentId}/departure`, {
      method: "POST",
    });
    if (!response.ok) {
      const data = await response.json();
      setError(data.message || "Unable to record departure");
      setBusy(false);
      return;
    }
    setBusy(false);
    router.refresh();
  }

  const label = !hasActiveRecord
    ? leftAt
      ? "Departure recorded"
      : "No active check-in"
    : busy
      ? "Recording..."
      : "Record departure";

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => void recordDeparture()}
        disabled={busy || !hasActiveRecord}
      >
        <LogOut className="mr-2 h-4 w-4" />
        {label}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
