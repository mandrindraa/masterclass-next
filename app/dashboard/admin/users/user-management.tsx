"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
    KeyRound,
    Search,
    Trash2,
    UserCheck,
    UserX,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { UserImport } from "./user-import";

export interface ManagedUser {
  id: string;
  email: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  createdAt: string;
  teacher: { firstName: string; lastName: string } | null;
  student: {
    firstName: string;
    lastName: string;
    studentCode: string;
    class: { name: string };
  } | null;
}

interface UserManagementProps {
  users: ManagedUser[];
}

export function UserManagement({ users }: UserManagementProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [pendingUser, setPendingUser] = useState<ManagedUser | null>(null);
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    user: ManagedUser;
    role: ManagedUser["role"];
  } | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    user: ManagedUser;
    status: ManagedUser["status"];
  } | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [savingId, setSavingId] = useState("");

  function updateFilters(next: { q?: string; role?: string; status?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    params.delete("page");
    router.push(`/dashboard/admin/users${params.size ? `?${params}` : ""}`);
  }

  async function patchUser(id: string, body: Record<string, unknown>) {
    setSavingId(id);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message ?? "Unable to update user.");
      setSuccess("User updated successfully.");
      router.refresh();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update user.",
      );
    } finally {
      setSavingId("");
    }
  }

  async function deleteUser() {
    if (!pendingUser) return;
    setSavingId(pendingUser.id);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/users/${pendingUser.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message ?? "Unable to delete user.");
      setSuccess(data.message);
      setPendingUser(null);
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete user.",
      );
    } finally {
      setSavingId("");
    }
  }

  async function confirmStatusChange() {
    if (!pendingStatusChange) return;
    await patchUser(pendingStatusChange.user.id, {
      status: pendingStatusChange.status,
    });
    setPendingStatusChange(null);
  }

  async function confirmRoleChange() {
    if (!pendingRoleChange) return;
    await patchUser(pendingRoleChange.user.id, {
      role: pendingRoleChange.role,
    });
    setPendingRoleChange(null);
  }

  function roleLabel(role: ManagedUser["role"]) {
    if (role === "ADMIN") return "Administrator";
    if (role === "TEACHER") return "Teacher";
    return "Student";
  }

  function statusLabel(status: ManagedUser["status"]) {
    return(0) + status.slice(1).toLowerCase();
  }

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <UserImport />
      </Card>

      {error && (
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

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") updateFilters({ q: query.trim() });
              }}
              placeholder="Search name or email"
              className="pl-9"
              aria-label="Search users"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => updateFilters({ q: query.trim() })}
          >
            Search
          </Button>
          <select
            value={searchParams.get("role") ?? ""}
            onChange={(event) => updateFilters({ role: event.target.value })}
            aria-label="Filter users by role"
            className="h-11 rounded-lg border border-input bg-muted px-3 text-sm text-foreground"
          >
            <option value="">All roles</option>
            <option value="STUDENT">Student</option>
            <option value="TEACHER">Teacher</option>
            <option value="ADMIN">Administrator</option>
          </select>
          <select
            value={searchParams.get("status") ?? ""}
            onChange={(event) => updateFilters({ status: event.target.value })}
            aria-label="Filter users by status"
            className="h-11 rounded-lg border border-input bg-muted px-3 text-sm text-foreground"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        <Table className="table-fixed min-w-262.5">
          <TableHeader>
            <TableRow>
              <TableHead className="w-55">User</TableHead>
              <TableHead className="w-37.5">Role</TableHead>
              <TableHead className="w-32.5">Status</TableHead>
              <TableHead className="w-55">Profile</TableHead>
              <TableHead className="w-32.5">Created</TableHead>
              <TableHead className="w-37.5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-28 text-center text-muted-foreground"
                >
                  No users match the current filters.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const person = user.teacher ?? user.student;
                const name = person
                  ? `${person.firstName} ${person.lastName}`
                  : user.email.split("@")[0];
                const busy = savingId === user.id;
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar email={user.email} className="size-9" />
                        <div>
                          <p className="font-medium text-foreground">{name}</p>
                          <p className="text-xs text-muted-foreground">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <select
                        value={user.role}
                        disabled={busy}
                        onChange={(event) => {
                          const nextRole = event.target
                            .value as ManagedUser["role"];
                          if (nextRole !== user.role) {
                            setPendingRoleChange({ user, role: nextRole });
                          }
                        }}
                        aria-label={`Role for ${name}`}
                        className="h-9 w-33 rounded-lg border border-input bg-muted px-2 text-xs font-medium text-foreground"
                      >
                        <option value="STUDENT">Student</option>
                        <option value="TEACHER">Teacher</option>
                        <option value="ADMIN">Administrator</option>
                      </select>
                    </TableCell>
                    <TableCell>
                      <select
                        value={user.status}
                        disabled={busy}
                        onChange={(event) => {
                          const nextStatus = event.target
                            .value as ManagedUser["status"];
                          if (nextStatus !== user.status) {
                            setPendingStatusChange({
                              user,
                              status: nextStatus,
                            });
                          }
                        }}
                        aria-label={`Status for ${name}`}
                        className="h-9 w-33 rounded-lg border border-input bg-muted px-2 text-xs font-medium text-foreground"
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="PENDING">Pending</option>
                        <option value="SUSPENDED">Suspended</option>
                      </select>
                    </TableCell>
                    <TableCell>
                      {user.student ? (
                        <span className="text-muted-foreground">
                          {user.student.studentCode} · {user.student.class.name}
                        </span>
                      ) : user.teacher ? (
                        <span className="text-muted-foreground">
                          Teacher profile
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          Administrator
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {user.status !== "ACTIVE" && (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            title="Activate user"
                            disabled={busy}
                            onClick={() =>
                              setPendingStatusChange({ user, status: "ACTIVE" })
                            }
                          >
                            <UserCheck className="size-4" />
                          </Button>
                        )}
                        {user.status !== "SUSPENDED" && (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            title="Suspend user"
                            disabled={busy}
                            onClick={() =>
                              setPendingStatusChange({
                                user,
                                status: "SUSPENDED",
                              })
                            }
                          >
                            <UserX className="size-4" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          title="Reset password"
                          disabled
                        >
                          <KeyRound className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          title="Delete user"
                          disabled={busy || user.role === "ADMIN"}
                          className="text-destructive"
                          onClick={() => setPendingUser(user)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog
        open={Boolean(pendingUser)}
        onOpenChange={(open) => !open && setPendingUser(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete user</DialogTitle>
            <DialogDescription>
              This will permanently delete {pendingUser?.email} and its linked
              profile.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingUser(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={Boolean(savingId)}
              onClick={() => void deleteUser()}
            >
              Delete user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingRoleChange)}
        onOpenChange={(open) => !open && setPendingRoleChange(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change user role</DialogTitle>
            <DialogDescription>
              Change {pendingRoleChange?.user.email} from{" "}
              {pendingRoleChange ? roleLabel(pendingRoleChange.user.role) : ""}{" "}
              to {pendingRoleChange ? roleLabel(pendingRoleChange.role) : ""}?
              This immediately changes the dashboard and permissions available
              to this account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingRoleChange(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={Boolean(savingId)}
              onClick={() => void confirmRoleChange()}
            >
              Confirm role change
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingStatusChange)}
        onOpenChange={(open) => !open && setPendingStatusChange(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change user status</DialogTitle>
            <DialogDescription>
              Change {pendingStatusChange?.user.email} from{" "}
              {pendingStatusChange ? pendingStatusChange.user.status : ""} to{" "}
              {pendingStatusChange ? pendingStatusChange.status : ""}? This will
              immediately affect the user's access.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingStatusChange(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={Boolean(savingId)}
              onClick={() => void confirmStatusChange()}
            >
              Confirm status change
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
