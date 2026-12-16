"use client";

import { useEffect, useState } from "react";
import { AutoThemeIcon, MoonIcon, SunIcon } from "./Icons";

type ThemeMode = "auto" | "light" | "dark";

const STORAGE_KEY = "lp-theme";

const OPTIONS: { value: ThemeMode; label: string; Icon: typeof SunIcon }[] = [
  { value: "auto", label: "自动", Icon: AutoThemeIcon },
  { value: "light", label: "白天", Icon: SunIcon },
  { value: "dark", label: "夜间", Icon: MoonIcon },
];

function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveTheme(mode: ThemeMode): "light" | "dark" {
  return mode === "dark" || (mode === "auto" && systemPrefersDark()) ? "dark" : "light";
}

let fadeTimer = 0;

function applyTheme(mode: ThemeMode, animate: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const next = resolveTheme(mode);
  const changed = root.dataset.theme !== next;
  root.dataset.theme = next;
  root.dataset.themeMode = mode;

  if (animate && changed && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.add("theme-fade");
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(() => root.classList.remove("theme-fade"), 440);
  } else if (!animate) {
    root.classList.remove("theme-fade");
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", next === "dark" ? "#0d1522" : "#f6f5f1");
}

export default function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>("auto");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      /* storage may be blocked */
    }
    const initial: ThemeMode = stored === "light" || stored === "dark" || stored === "auto" ? stored : "auto";
    setMode(initial);
    setReady(true);
    applyTheme(initial, false);
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyTheme(mode, true);
    if (mode !== "auto") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("auto", true);
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, [mode, ready]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const value = event.newValue;
      if (value === "auto" || value === "light" || value === "dark") setMode(value);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const choose = (next: ThemeMode) => {
    setMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="theme-switch" role="group" aria-label="主题切换">
      <span className="theme-switch-label">主题</span>
      <div className="theme-switch-track">
        {OPTIONS.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            className="theme-switch-btn"
            data-active={mode === value ? "true" : "false"}
            aria-pressed={mode === value}
            onClick={() => choose(value)}
            title={`${label}主题`}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
