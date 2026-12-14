"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    formatAttendanceTime,
    getAttendanceStatusBadgeClass,
} from "@/lib/attendance-ui";
import {
    AlertCircle,
    Camera,
    CheckCircle2,
    Clock3,
    Loader2,
    Lock,
    LogIn,
    LogOut,
    ScanLine,
    Search,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type TeacherRecordItem = {
  id: string;
  teacherId: string;
  firstName: string;
  lastName: string;
  teacherCode: string;
  status: string;
  scannedAt: string;
  leftAt: string | null;
};

type ActiveTeacherItem = {
  id: string;
  firstName: string;
  lastName: string;
  teacherCode: string;
};

type FilterTab = "ALL" | "ON_CAMPUS" | "DEPARTED" | "PENDING";

export function TeacherScannerView({
  sessionId,
  isClosed: initialClosed,
  initialRecords,
  activeTeachers,
}: {
  sessionId: string;
  isClosed: boolean;
  initialRecords: TeacherRecordItem[];
  activeTeachers: ActiveTeacherItem[];
}) {
  const router = useRouter();
  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const actionRef = useRef<"ARRIVAL" | "DEPARTURE">("ARRIVAL");
  const lastScanRef = useRef<{ key: string; at: number } | null>(null);

  const [records, setRecords] = useState(initialRecords);
  const [isClosed, setIsClosed] = useState(initialClosed);
  const [code, setCode] = useState("");
  const [action, setAction] = useState<"ARRIVAL" | "DEPARTURE">("ARRIVAL");
  const [filterTab, setFilterTab] = useState<FilterTab>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "info" | "success" | "error";
    text: string;
  } | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    actionRef.current = action;
  }, [action]);

  useEffect(() => {
    if (isClosed) return;
    let active = true;

    async function startCamera() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!active) return;
        const scanner = new Html5Qrcode("teacher-attendance-reader");
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            const currentAction = actionRef.current;
            const key = `${currentAction}:${decodedText.trim()}`;
            const now = Date.now();
            if (
              lastScanRef.current &&
              lastScanRef.current.key === key &&
              now - lastScanRef.current.at < 2500
            ) {
              return;
            }
            lastScanRef.current = { key, at: now };
            void submitScan(decodedText, currentAction);
          },
          () => undefined,
        );
        if (active) setIsScanning(true);
      } catch {
        if (active) {
          setFeedback({
            type: "info",
            text: "Camera unavailable. Enter a teacher QR code or use quick actions below.",
          });
        }
      }
    }

    void startCamera();
    return () => {
      active = false;
      const scanner = scannerRef.current;
      if (scanner) {
        void scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => undefined);
      }
    };
    // Camera lifecycle is bound to this session only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isClosed, sessionId]);

  async function submitScan(
    teacherCode: string,
    scanAction: "ARRIVAL" | "DEPARTURE",
  ) {
    const normalized = teacherCode.trim();
    if (!normalized || isClosed) return;

    setBusy(true);
    try {
      const response = await fetch("/api/teacher-attendance/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          teacherCode: normalized,
          action: scanAction,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.message || "Unable to record teacher attendance.",
        });
        return;
      }

      const nextRecord: TeacherRecordItem = {
        id: data.id,
        teacherId: data.teacher?.id ?? data.teacherId,
        firstName: data.teacher.firstName,
        lastName: data.teacher.lastName,
        teacherCode: data.teacher.teacherCode,
        status: data.status,
        scannedAt: data.scannedAt,
        leftAt: data.leftAt ?? null,
      };

      setRecords((current) => [
        nextRecord,
        ...current.filter(
          (item) => item.teacherCode !== nextRecord.teacherCode,
        ),
      ]);
      setCode("");
      setFeedback({
        type: "success",
        text:
          scanAction === "ARRIVAL"
            ? `${nextRecord.firstName} ${nextRecord.lastName} checked in.`
            : `${nextRecord.firstName} ${nextRecord.lastName} departure recorded.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while recording teacher attendance.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function closeSession() {
    setBusy(true);
    try {
      const response = await fetch(
        `/api/teacher-attendance/sessions/${sessionId}/close`,
        { method: "PATCH" },
      );
      const data = await response.json();
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.message || "Unable to close session.",
        });
        setBusy(false);
        return;
      }
      setIsClosed(true);
      router.refresh();
      router.push("/dashboard/admin/attendance");
    } catch {
      setFeedback({
        type: "error",
        text: "Unable to close session.",
      });
      setBusy(false);
    }
  }

  const recordedTeacherIds = new Set(records.map((item) => item.teacherId));
  const pendingTeachers = activeTeachers.filter(
    (teacher) => !recordedTeacherIds.has(teacher.id),
  );

  const arrivedCount = records.filter(
    (record) => record.status !== "ABSENT",
  ).length;
  const departedCount = records.filter(
    (record) => record.leftAt !== null,
  ).length;
  const onCampusCount = records.filter(
    (record) => record.status !== "ABSENT" && record.leftAt === null,
  ).length;
  const absentOrPendingCount = isClosed
    ? records.filter((record) => record.status === "ABSENT").length
    : pendingTeachers.length;

  const matchesSearch = (firstName: string, lastName: string, qrCode: string) =>
    `${firstName} ${lastName} ${qrCode}`
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());

  const visibleRecords = records.filter((record) => {
    if (!matchesSearch(record.firstName, record.lastName, record.teacherCode)) {
      return false;
    }
    if (filterTab === "ON_CAMPUS") {
      return record.status !== "ABSENT" && record.leftAt === null;
    }
    if (filterTab === "DEPARTED") {
      return record.leftAt !== null;
    }
    return true;
  });

  const visiblePending = pendingTeachers.filter((teacher) =>
    matchesSearch(teacher.firstName, teacher.lastName, teacher.teacherCode),
  );

  return (
    <div className="space-y-6">
      {isClosed && (
        <Alert>
          <Lock className="h-4 w-4" />
          <AlertDescription>
            This teacher attendance session is closed. Unrecorded teachers have
            been marked absent and records are now read-only.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Active Teachers",
            value: activeTeachers.length,
            icon: Users,
          },
          {
            label: "Arrived / Present",
            value: arrivedCount,
            icon: CheckCircle2,
          },
          {
            label: "Departed",
            value: departedCount,
            icon: LogOut,
          },
          {
            label: isClosed ? "Absent" : "Pending Arrival",
            value: absentOrPendingCount,
            icon: Clock3,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="bg-muted border-border p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-foreground">
                {stat.value}
              </p>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                Teacher QR scanner
              </h2>
              <p className="text-sm text-muted-foreground">
                Choose arrival or departure before scanning.
              </p>
            </div>
            <Camera className="h-5 w-5 text-foreground" />
          </div>

          <div
            className="mb-4 grid grid-cols-2 gap-2"
            role="group"
            aria-label="Scan mode"
          >
            <Button
              type="button"
              variant={action === "ARRIVAL" ? "default" : "outline"}
              disabled={isClosed}
              onClick={() => setAction("ARRIVAL")}
            >
              <LogIn className="mr-2 h-4 w-4" />
              Arrival
            </Button>
            <Button
              type="button"
              variant={action === "DEPARTURE" ? "default" : "outline"}
              disabled={isClosed}
              onClick={() => setAction("DEPARTURE")}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Departure
            </Button>
          </div>

          <div
            id="teacher-attendance-reader"
            className="min-h-60 overflow-hidden rounded-lg border border-dashed border-input bg-background"
          />

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitScan(code, action);
            }}
            className="mt-4 flex gap-2"
          >
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              disabled={isClosed}
              placeholder="Enter teacher code (TCH-...)"
              className="h-10 min-w-0 flex-1 rounded-md border border-input bg-muted px-3 text-sm text-foreground placeholder:text-muted-foreground"
            />
            <Button type="submit" disabled={isClosed || busy || !code.trim()}>
              {busy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ScanLine className="mr-2 h-4 w-4" />
              )}
              Record
            </Button>
          </form>

          <div role="status" className="mt-3 min-h-6">
            {feedback ? (
              <p
                className={`flex items-center gap-1.5 text-sm ${
                  feedback.type === "error"
                    ? "text-destructive"
                    : feedback.type === "success"
                      ? "text-success"
                      : "text-muted-foreground"
                }`}
              >
                {feedback.type === "error" && (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                {feedback.type === "success" && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {isClosed
                  ? "Session closed."
                  : isScanning
                    ? `Camera ready · ${action === "ARRIVAL" ? "Scanning arrivals" : "Scanning departures"}`
                    : "Starting camera..."}
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => void closeSession()}
            disabled={isClosed || busy}
            className="mt-5 w-full"
          >
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Lock className="mr-2 h-4 w-4" />
            )}
            {isClosed ? "Session closed" : "Close session & mark absences"}
          </Button>
        </Card>

        <Card className="overflow-hidden border-border bg-card">
          <div className="space-y-4 border-b border-border p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold text-foreground">
                  Teacher roster & log
                </h2>
                <p className="text-sm text-muted-foreground">
                  {onCampusCount} currently on campus · {departedCount} departed
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Filter by name or code..."
                  className="pl-9"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { key: "ALL" as const, label: `Recorded (${records.length})` },
                {
                  key: "ON_CAMPUS" as const,
                  label: `On campus (${onCampusCount})`,
                },
                {
                  key: "DEPARTED" as const,
                  label: `Departed (${departedCount})`,
                },
                ...(!isClosed
                  ? [
                      {
                        key: "PENDING" as const,
                        label: `Pending (${pendingTeachers.length})`,
                      },
                    ]
                  : []),
              ].map((tab) => (
                <Button
                  key={tab.key}
                  type="button"
                  size="sm"
                  variant={filterTab === tab.key ? "default" : "outline"}
                  onClick={() => setFilterTab(tab.key)}
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            {filterTab === "PENDING" ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3">Teacher</th>
                    <th className="px-5 py-3">QR Code</th>
                    <th className="px-5 py-3 text-right">Quick action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visiblePending.map((teacher) => (
                    <tr key={teacher.id} className="text-foreground">
                      <td className="px-5 py-3 font-medium">
                        <Link
                          href={`/dashboard/admin/teachers/${teacher.id}`}
                          className="hover:underline"
                        >
                          {teacher.firstName} {teacher.lastName}
                        </Link>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-muted-foreground">
                        {teacher.teacherCode}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy || isClosed}
                          onClick={() =>
                            void submitScan(teacher.teacherCode, "ARRIVAL")
                          }
                        >
                          <LogIn className="mr-1.5 h-3.5 w-3.5" />
                          Mark arrival
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {visiblePending.length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-5 py-8 text-center text-muted-foreground"
                      >
                        All active teachers have been recorded in this session.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3">Teacher</th>
                    <th className="px-5 py-3">QR Code</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Arrival</th>
                    <th className="px-5 py-3">Departure</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleRecords.map((record) => (
                    <tr key={record.id} className="text-foreground">
                      <td className="px-5 py-3 font-medium">
                        <Link
                          href={`/dashboard/admin/teachers/${record.teacherId}`}
                          className="hover:underline"
                        >
                          {record.firstName} {record.lastName}
                        </Link>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-muted-foreground">
                        {record.teacherCode}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getAttendanceStatusBadgeClass(record.status)}`}
                        >
                          {record.status.toLowerCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {record.status === "ABSENT"
                          ? "—"
                          : formatAttendanceTime(record.scannedAt)}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {formatAttendanceTime(record.leftAt)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {!isClosed &&
                        record.status !== "ABSENT" &&
                        !record.leftAt ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void submitScan(record.teacherCode, "DEPARTURE")
                            }
                          >
                            <LogOut className="mr-1.5 h-3.5 w-3.5" />
                            Record departure
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {record.leftAt ? "Completed" : "—"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {visibleRecords.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-8 text-center text-muted-foreground"
                      >
                        No teacher attendance records match this view.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
