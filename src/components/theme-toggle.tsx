"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

const emptySubscribe = () => () => {};
const THEME_NO_TRANSITION_CLASS = "theme-no-transition";
let activeViewTransition: ViewTransition | undefined;

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Ativar modo claro" : "Ativar modo escuro";

  const handleToggle = () => {
    const nextTheme = isDark ? "light" : "dark";
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (
      !prefersReducedMotion &&
      typeof document.startViewTransition === "function"
    ) {
      const transition = document.startViewTransition(() => {
        root.classList.add(THEME_NO_TRANSITION_CLASS);
        flushSync(() => {
          setTheme(nextTheme);
        });
        root.classList.remove("light", "dark");
        root.classList.add(nextTheme);
        root.style.colorScheme = nextTheme;
      });

      activeViewTransition = transition;
      transition.finished.finally(() => {
        if (activeViewTransition === transition) {
          root.classList.remove(THEME_NO_TRANSITION_CLASS);
          activeViewTransition = undefined;
        }
      });
      return;
    }

    setTheme(nextTheme);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={handleToggle}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
    >
      {isDark ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
      <span className="sr-only">{label}</span>
    </Button>
  );
}
