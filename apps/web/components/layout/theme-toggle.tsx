"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="h-7 w-12" />;

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Prebaci na svetlu temu" : "Prebaci na tamnu temu"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-300 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isDark
          ? "border-primary/30 bg-primary/20"
          : "border-amber-300/50 bg-amber-100 dark:bg-amber-100"
      }`}
    >
      {/* Knob */}
      <span
        className={`pointer-events-none relative flex h-5 w-5 items-center justify-center rounded-full shadow-md transition-all duration-300 ease-in-out ${
          isDark
            ? "translate-x-[22px] bg-primary"
            : "translate-x-[3px] bg-amber-400"
        }`}
      >
        {/* Sun icon — visible in light */}
        <Sun
          className={`absolute h-3 w-3 text-white transition-all duration-300 ${
            isDark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          }`}
        />
        {/* Moon icon — visible in dark */}
        <Moon
          className={`absolute h-3 w-3 text-white transition-all duration-300 ${
            isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}
