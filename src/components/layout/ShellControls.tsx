"use client";

import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { usePrivacy } from "./PrivacyProvider";
import { useTheme } from "./ThemeProvider";

const ICON_BUTTON =
  "grid place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function PrivacyToggle({ className }: { className?: string }) {
  const { hidden, toggle } = usePrivacy();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}
      aria-pressed={hidden}
      className={cn(ICON_BUTTON, "h-9 w-9", className)}
    >
      {hidden ? <EyeOff className="h-[17px] w-[17px]" /> : <Eye className="h-[17px] w-[17px]" />}
    </button>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"}
      className={cn(ICON_BUTTON, "h-9 w-9", className)}
    >
      {theme === "dark" ? (
        <Sun className="h-[17px] w-[17px]" />
      ) : (
        <Moon className="h-[17px] w-[17px]" />
      )}
    </button>
  );
}

/** The app icon (public/icons/icon.svg, the same drawing as the PWA and favicon). */
export function BrandMark() {
  return (
    <Image src="/icons/icon.svg" alt="" width={26} height={26} unoptimized className="shrink-0" />
  );
}
