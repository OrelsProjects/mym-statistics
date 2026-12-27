"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import {
  THEME_DARK,
  THEME_LIGHT,
  applyThemeToRoot,
  isIpadPath,
  nextTheme,
  resolveStoredTheme,
  themeToggleLabel,
  type SiteTheme,
} from "@/lib/theme";
import "./siteThemeToggle.css";

function currentTheme(theme: string | undefined, resolved: string | undefined): SiteTheme {
  return resolveStoredTheme(resolved || theme);
}

export default function SiteThemeToggle({ variant = "float" }: { variant?: "float" | "inline" }) {
  const pathname = usePathname();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isIpadPath(pathname)) return;
    applyThemeToRoot(document.documentElement, THEME_LIGHT);
  }, [pathname]);

  if (isIpadPath(pathname)) return null;

  const active = mounted ? currentTheme(theme, resolvedTheme) : THEME_LIGHT;
  const dark = active === THEME_DARK;
  const label = themeToggleLabel(pathname, active);

  return (
    <button
      type="button"
      className={`site-theme-toggle site-theme-toggle-${variant}`}
      data-testid="site-theme-toggle"
      aria-label={label}
      title={label}
      aria-pressed={dark}
      onClick={() => {
        const next = nextTheme(active);
        setTheme(next);
        applyThemeToRoot(document.documentElement, next);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", next === THEME_DARK ? "#0f1724" : "#FFFFFF");
      }}
    >
      {dark ? <Sun className="site-theme-toggle-ico" aria-hidden strokeWidth={1.9} /> : <Moon className="site-theme-toggle-ico" aria-hidden strokeWidth={1.9} />}
    </button>
  );
}
