"use client";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";

export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();
  const nextLocale = locale === "en" ? "fr" : "en";

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => setLocale(nextLocale)}
      aria-label={
        locale === "en" ? "Switch language to French" : "Passer en anglais"
      }
      className="gap-2 px-2.5 font-medium"
    >
      <span className="text-base leading-none" aria-hidden="true">
        {locale === "en" ? "🇬🇧" : "🇫🇷"}
      </span>
      <span className="hidden sm:inline">
        {locale === "en" ? "English" : "Français"}
      </span>
    </Button>
  );
}
