"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { AlertCircle, FileDown, FileEdit, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function UserImport() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setSuccess("");
    setIsImporting(true);

    const body = new FormData();
    body.set("file", file);

    try {
      const response = await fetch("/api/users/import", {
        method: "POST",
        body,
      });
      const data = await response.json();

      if (!response.ok) {
        const details = Array.isArray(data.errors)
          ? ` ${data.errors.join(" ")}`
          : "";
        throw new Error(`${data.message ?? "User import failed."}${details}`);
      }

      setSuccess(`${data.importedCount} users imported successfully.`);
      router.refresh();
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : "User import failed.",
      );
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <a
          href="/templates/student-import-template.csv"
          download="student-import-template.csv"
          className={buttonVariants({ variant: "outline" })}
        >
          <FileDown className="h-4 w-4" />
          Download template file
        </a>
        <Button
          type="button"
          variant="outline"
          disabled={isImporting}
          onClick={() => inputRef.current?.click()}
        >
          {isImporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileEdit className="h-4 w-4" />
          )}
          {isImporting ? "Importing users" : "Import from file"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          aria-label="Choose user CSV file"
          onChange={handleImport}
        />
      </div>

      {success && (
        <Alert className="border-border bg-muted text-foreground">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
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
    </div>
  );
}
