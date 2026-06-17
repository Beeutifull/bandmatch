"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

export function ThemeToggle() {
  // resolvedTheme = stvarno primenjena tema ("light"/"dark"), čak i kad je
  // podešavanje "system" — tako switch tačno odražava prikazanu temu.
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="h-7 w-12" />;

  const isDark = resolvedTheme === "dark";

  function handleToggle() {
    const newTheme = isDark ? "light" : "dark";

    // If View Transition API is not available, just switch instantly
    if (!document.startViewTransition) {
      setTheme(newTheme);
      return;
    }

    // Get toggle button position for circular reveal origin
    const rect = ref.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 0;

    // Set CSS custom properties for the animation origin
    document.documentElement.style.setProperty("--theme-toggle-x", `${x}px`);
    document.documentElement.style.setProperty("--theme-toggle-y", `${y}px`);

    const transition = document.startViewTransition(() => {
      setTheme(newTheme);
    });

    // Disable default crossfade, use our clip-path animation
    transition.ready.then(() => {
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  }

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Prebaci na svetlu temu" : "Prebaci na tamnu temu"}
      onClick={handleToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isDark
          ? "border-primary/30 bg-primary/20"
          : "border-amber-300/50 bg-amber-100"
      }`}
    >
      {/* Track ghost icons */}
      <Sun className={`absolute left-1 h-3 w-3 transition-opacity duration-500 ${isDark ? "opacity-20 text-muted-foreground" : "opacity-0"}`} />
      <Moon className={`absolute right-1 h-3 w-3 transition-opacity duration-500 ${isDark ? "opacity-0" : "opacity-20 text-muted-foreground"}`} />

      {/* Knob with bounce */}
      <span
        className={`pointer-events-none relative flex h-5 w-5 items-center justify-center rounded-full shadow-lg transition-transform duration-500 [transition-timing-function:cubic-bezier(0.68,-0.55,0.265,1.55)] ${
          isDark ? "translate-x-[22px] bg-primary" : "translate-x-[3px] bg-amber-400"
        }`}
      >
        <Sun
          className={`absolute h-3 w-3 text-white transition-all duration-500 ${
            isDark ? "rotate-180 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          }`}
        />
        <Moon
          className={`absolute h-3 w-3 text-white transition-all duration-500 ${
            isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-180 scale-0 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}
