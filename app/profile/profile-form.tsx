"use client";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    AlertCircle,
    CheckCircle2,
    KeyRound,
    Save,
    UserRound,
} from "lucide-react";
import { useState } from "react";

export interface ProfileData {
  id: string;
  email: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  createdAt: string;
  teacher: {
    firstName: string;
    lastName: string;
    teacherCode: string;
    phone: string | null;
    validatedAt: string | null;
  } | null;
  student: {
    firstName: string;
    lastName: string;
    birthDate: string | null;
    studentCode: string;
    class: { name: string; level: string };
    academicYear: { label: string };
  } | null;
}

export function ProfileForm({ profile }: { profile: ProfileData }) {
  const person = profile.teacher ?? profile.student;
  const [email, setEmail] = useState(profile.email);
  const [firstName, setFirstName] = useState(person?.firstName ?? "");
  const [lastName, setLastName] = useState(person?.lastName ?? "");
  const [phone, setPhone] = useState(profile.teacher?.phone ?? "");
  const [birthDate, setBirthDate] = useState(profile.student?.birthDate ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
          const response = await fetch("/api/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email,
              firstName,
              lastName,
              phone,
              birthDate,
              currentPassword,
              newPassword,
              confirmPassword,
            }),
          });
          const data = await response.json();
          if (!response.ok)
            throw new Error(data.message ?? "Unable to update profile.");
          setMessage({ type: "success", text: data.message });
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
        } catch (error) {
          setMessage({
            type: "error",
            text:
              error instanceof Error
                ? error.message
                : "Unable to update profile.",
          });
        } finally {
          setSaving(false);
        }
      }}
      className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]"
    >
      <Card className="h-fit">
        <CardContent className="flex flex-col items-center text-center">
          <Avatar email={email} className="size-20 text-2xl" />
          <p className="mt-4 font-semibold">
            {[firstName, lastName].filter(Boolean).join(" ") || email}
          </p>
          <p className="text-muted-foreground text-sm">
            {profile.role.toLowerCase()}
          </p>
          {profile.teacher && (
            <div className="mt-5 w-full space-y-2 border-t border-border pt-4 text-left">
              <div>
                <span className="text-muted-foreground">Teacher QR code</span>
                <p className="font-mono font-medium">
                  {profile.teacher.teacherCode}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Validation</span>
                <p className="font-medium">
                  {profile.teacher.validatedAt ? "Validated" : "Pending"}
                </p>
              </div>
            </div>
          )}
          {profile.student && (
            <div className="mt-5 w-full space-y-2 border-t border-border pt-4 text-left">
              <div>
                <span className="text-muted-foreground">Student code</span>
                <p className="font-medium">{profile.student.studentCode}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Class</span>
                <p className="font-medium">{profile.student.class.name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Academic year</span>
                <p className="font-medium">
                  {profile.student.academicYear.label}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-5" />
              Personal information
            </CardTitle>
            <CardDescription>
              Manage the details associated with your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            {profile.role !== "ADMIN" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="firstName">First name</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last name</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    required
                  />
                </div>
              </>
            )}
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            {profile.role === "TEACHER" && (
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="phone">Phone number</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+261 ..."
                />
              </div>
            )}
            {profile.role === "STUDENT" && (
              <div className="space-y-2">
                <Label htmlFor="birthDate">Birth date</Label>
                <Input
                  id="birthDate"
                  type="date"
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-5" />
              Change password
            </CardTitle>
            <CardDescription>
              Leave these fields empty if you do not want to change your
              password.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={8}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={8}
                autoComplete="new-password"
              />
            </div>
          </CardContent>
          <CardFooter className="justify-end gap-3">
            {message && (
              <div
                className={`mr-auto flex items-center gap-2 text-sm ${message.type === "success" ? "text-success" : "text-destructive"}`}
                role="alert"
              >
                {message.type === "success" ? (
                  <CheckCircle2 className="size-4" />
                ) : (
                  <AlertCircle className="size-4" />
                )}
                {message.text}
              </div>
            )}
            <Button type="submit" disabled={saving}>
              <Save />
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </form>
  );
}
