export function formatAttendanceDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toISOString().slice(0, 10);
}

export function formatAttendanceTime(
  value: Date | string | null | undefined,
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Indian/Antananarivo",
  }).format(date);
}

export function getAttendanceStatusBadgeClass(status: string): string {
  switch (status) {
    case "PRESENT":
      return "bg-success/15 text-success border-success/30";
    case "LATE":
      return "bg-warning/15 text-warning-foreground border-warning/30";
    case "ABSENT":
      return "bg-destructive/15 text-destructive border-destructive/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}
