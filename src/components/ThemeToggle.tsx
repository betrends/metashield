"use client";

// Light / dark switch. Until someone uses it, the site is dark unless the
// device is set to light mode (and follows that setting live). Using the
// switch saves the choice on this device (localStorage "ms-theme"); it's
// applied before the page paints by the inline script in app/layout.tsx.

import { useEffect, useState } from "react";
import { THEME_STORAGE_KEY } from "@/lib/theme";

type Theme = "light" | "dark";

function applyTheme(theme: Theme, save = true) {
  const root = document.documentElement;
  if (theme === "dark") root.setAttribute("data-theme", "dark");
  else root.removeAttribute("data-theme");
  if (save) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Private mode etc.: the switch still works for this visit.
    }
  }
  window.dispatchEvent(new CustomEvent("ms-theme", { detail: theme }));
}

function savedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    // The saved theme is only known in the browser, after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    // Keep every switch on the page in step.
    const onChange = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener("ms-theme", onChange);
    // No saved choice: follow the device's light/dark setting as it changes.
    const media = window.matchMedia?.("(prefers-color-scheme: light)");
    const onSystem = () => {
      if (!savedTheme()) applyTheme(media?.matches ? "light" : "dark", false);
    };
    media?.addEventListener?.("change", onSystem);
    return () => {
      window.removeEventListener("ms-theme", onChange);
      media?.removeEventListener?.("change", onSystem);
    };
  }, []);
  return [theme, () => applyTheme(theme === "dark" ? "light" : "dark")];
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

// Round icon button (headers, top bars).
export function ThemeToggle({
  className = "",
  labels = { toDark: "Switch to dark mode", toLight: "Switch to light mode" },
}: {
  className?: string;
  labels?: { toDark: string; toLight: string };
}) {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? labels.toLight : labels.toDark}
      title={dark ? labels.toLight : labels.toDark}
      className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${className}`}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

// Full-width row with a label (menus, sidebars).
export function ThemeToggleRow({ className = "", label = "Dark mode" }: { className?: string; label?: string }) {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={dark}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${className}`}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
      <span className="flex-1 text-left">{label}</span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${dark ? "bg-brand-500" : "bg-ink-300"}`}
      >
        <span className={`absolute h-4 w-4 rounded-full bg-surface shadow transition-transform ${dark ? "translate-x-[18px]" : "translate-x-0.5"}`} />
      </span>
    </button>
  );
}
