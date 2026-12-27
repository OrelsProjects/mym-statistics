import Link from "next/link";
import { languageCounterpart } from "@/lib/deepsiamEnPaths";

/** Direct Hebrew/English switch to the exact counterpart page. Hidden when no English page exists. */
export function LanguageSwitch({ path, locale }: { path: string; locale: "he" | "en" }) {
  const pair = languageCounterpart(path);
  if (!pair) return null;
  const href = locale === "he" ? pair.en : pair.he;
  const label = locale === "he" ? "English" : "עברית";
  const aria = locale === "he" ? "Switch to English" : "מעבר לעברית";
  return (
    <Link
      href={href}
      hrefLang={locale === "he" ? "en" : "he"}
      lang={locale === "he" ? "en" : "he"}
      aria-label={aria}
      data-testid="deepsiam-lang-switch"
      className="inline-flex min-h-11 items-center rounded-full border border-[#7ecfcb] bg-white px-3 text-sm font-extrabold text-[#0b4f5e] shadow-sm"
    >
      {label}
    </Link>
  );
}
