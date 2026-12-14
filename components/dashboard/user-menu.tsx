"use client";

import { Avatar } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/lib/i18n";
import { LogOut, Menu, Moon, Sun, User } from "lucide-react";
import { signOut } from "next-auth/react";
import { useTheme } from "@/components/theme-provider";
import Link from "next/link";
import { useSyncExternalStore } from "react";

function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

interface UserMenuProps {
  userEmail?: string;
  displayName?: string;
  role?: string;
  links: { label: string; href: string; icon: React.ReactNode }[];
}

export function UserMenu({
  userEmail,
  displayName,
  role,
  links,
}: UserMenuProps) {
  const { theme, setTheme } = useTheme();
  const { t } = useLanguage();
  const mounted = useMounted();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex min-h-11 items-center justify-center rounded-xl border border-transparent px-1 outline-none transition-colors hover:border-border hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring md:px-2"
        aria-label={`Open account menu for ${displayName ?? userEmail ?? "current user"}`}
      >
        <Menu className="size-5 md:hidden" aria-hidden="true" />
        <span className="hidden items-center gap-2.5 md:flex">
          <Avatar email={userEmail} className="size-9" />
          <span className="hidden min-w-0 text-left xl:block">
            <span className="block max-w-40 truncate text-sm font-semibold leading-tight text-foreground">
              {displayName ?? userEmail?.split("@")[0] ?? "Account"}
            </span>
            <span className="mt-0.5 block text-xs capitalize text-muted-foreground">
              {role?.toLowerCase()}
            </span>
          </span>
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DropdownMenuLabel className="md:hidden">Navigation</DropdownMenuLabel>
        {links.map((link) => (
          <DropdownMenuItem
            key={link.href}
            className="md:hidden"
            render={<Link href={link.href} />}
          >
            {link.icon}
            {link.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator className="md:hidden" />

        <DropdownMenuLabel>
          <p className="truncate text-foreground font-medium right-0">
            {userEmail}
          </p>
          <p className="capitalize right-0">{role?.toLowerCase()}</p>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() =>
            mounted && setTheme(theme === "dark" ? "light" : "dark")
          }
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </DropdownMenuItem>

        <DropdownMenuItem render={<Link href="/profile" />}>
          <User className="h-4 w-4" />
          {t("profile")}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => signOut({ redirectTo: "/login" })}
          className="text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
