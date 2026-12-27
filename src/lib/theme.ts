export const THEME_STORAGE_KEY = "theme";
export const THEME_LIGHT = "light";
export const THEME_DARK = "dark";

export type SiteTheme = typeof THEME_LIGHT | typeof THEME_DARK;

export function isIpadPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return path === "/ipad" || path.startsWith("/ipad/");
}

export function isEnglishPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === "/en" || pathname.startsWith("/en/");
}

/** First-time visitors stay in Light Mode. Only an explicit saved "dark" turns Dark Mode on. */
export function resolveStoredTheme(raw: string | null | undefined): SiteTheme {
  return raw === THEME_DARK ? THEME_DARK : THEME_LIGHT;
}

export function themeForPath(pathname: string | null | undefined, stored: string | null | undefined): SiteTheme {
  if (isIpadPath(pathname)) return THEME_LIGHT;
  return resolveStoredTheme(stored);
}

export function nextTheme(current: SiteTheme): SiteTheme {
  return current === THEME_DARK ? THEME_LIGHT : THEME_DARK;
}

export function themeToggleLabel(pathname: string | null | undefined, current: SiteTheme): string {
  const english = isEnglishPath(pathname);
  if (current === THEME_DARK) return english ? "Switch to light mode" : "מעבר למצב בהיר";
  return english ? "Switch to dark mode" : "מעבר למצב כהה";
}

export function applyThemeToRoot(
  root: { classList: { add: (c: string) => void; remove: (c: string) => void }; setAttribute: (k: string, v: string) => void; style: { colorScheme: string } },
  theme: SiteTheme,
) {
  const dark = theme === THEME_DARK;
  if (dark) {
    root.classList.add(THEME_DARK);
    root.classList.remove(THEME_LIGHT);
  } else {
    root.classList.add(THEME_LIGHT);
    root.classList.remove(THEME_DARK);
  }
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
}

/** Blocking head script: apply the saved theme before first paint. /ipad stays light. */
export const THEME_BOOT_SCRIPT = `(function(){try{var p=location.pathname||"";if(p==="/ipad"||p.indexOf("/ipad/")===0){var r=document.documentElement;r.classList.remove("dark");r.classList.add("light");r.setAttribute("data-theme","light");r.style.colorScheme="light";return;}var t=null;try{t=localStorage.getItem("${THEME_STORAGE_KEY}");}catch(e){}var dark=t==="dark";var el=document.documentElement;el.classList.toggle("dark",dark);el.classList.toggle("light",!dark);el.setAttribute("data-theme",dark?"dark":"light");el.style.colorScheme=dark?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",dark?"#0f1724":"#FFFFFF");}catch(e){}})();`;
