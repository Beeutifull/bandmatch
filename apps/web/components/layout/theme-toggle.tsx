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
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isDark
          ? "border-primary/30 bg-primary/20"
          : "border-amber-300/50 bg-amber-100"
      }`}
    >
      {/* Track background icons (subtle, behind the knob) */}
      <Sun className={`absolute left-1 h-3 w-3 transition-opacity duration-500 ${isDark ? "opacity-20 text-muted-foreground" : "opacity-0"}`} />
      <Moon className={`absolute right-1 h-3 w-3 transition-opacity duration-500 ${isDark ? "opacity-0" : "opacity-20 text-muted-foreground"}`} />

      {/* Knob with bounce */}
      <span
        className={`pointer-events-none relative flex h-5 w-5 items-center justify-center rounded-full shadow-lg transition-transform duration-500 [transition-timing-function:cubic-bezier(0.68,-0.55,0.265,1.55)] ${
          isDark
            ? "translate-x-[22px] bg-primary"
            : "translate-x-[3px] bg-amber-400"
        }`}
      >
        {/* Sun icon — visible in light mode */}
        <Sun
          className={`absolute h-3 w-3 text-white transition-all duration-500 ${
            isDark
              ? "rotate-180 scale-0 opacity-0"
              : "rotate-0 scale-100 opacity-100"
          }`}
        />
        {/* Moon icon — visible in dark mode */}
        <Moon
          className={`absolute h-3 w-3 text-white transition-all duration-500 ${
            isDark
              ? "rotate-0 scale-100 opacity-100"
              : "-rotate-180 scale-0 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}
