"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// Below lg the tab bar owns the bottom of the screen, so toasts drop in from the top instead.
const MOBILE_QUERY = "(max-width: 1023px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useIsBelowLg() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );
}

const TOP_UNDER_NOTCH = "calc(env(safe-area-inset-top) + 0.75rem)";

/**
 * App-wide toasts: a card with a tinted icon chip and a thin stripe in the toast's colour
 * (styles in globals.css under `.hl-toast`). Bottom-right on desktop, top-centre under the
 * notch on phones and the installed PWA.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const belowLg = useIsBelowLg();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position={belowLg ? "top-center" : "bottom-right"}
      offset={belowLg ? { top: TOP_UNDER_NOTCH } : undefined}
      mobileOffset={{ top: TOP_UNDER_NOTCH, left: "0.75rem", right: "0.75rem" }}
      gap={10}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "hsl(var(--card))",
          "--normal-text": "hsl(var(--card-foreground))",
          "--normal-border": "hsl(var(--border))",
          "--border-radius": "0.875rem",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "hl-toast",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
