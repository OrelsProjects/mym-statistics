import Link from "next/link";
import { languageCounterpart } from "@/lib/deepsiamEnPaths";

const LABELS = { he: "עברית", en: "English", ru: "Русский" } as const;
const ARIA = {
  he: { he: "עברית", en: "מעבר לאנגלית", ru: "מעבר לרוסית" },
  en: { he: "Switch to Hebrew", en: "English", ru: "Switch to Russian" },
  ru: { he: "Перейти на иврит", en: "Перейти на английский", ru: "Русский" },
} as const;

/** Hebrew / English / Russian switch to the exact counterpart page. Hidden when no translated page exists. */
export function LanguageSwitch({ path, locale }: { path: string; locale: "he" | "en" | "ru" }) {
  const trio = languageCounterpart(path);
  if (!trio) return null;
  return (
    <nav
      aria-label={locale === "he" ? "בחירת שפה" : locale === "ru" ? "Выбор языка" : "Language"}
      data-testid="deepsiam-lang-switch"
      className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#7ecfcb] bg-white p-1 shadow-sm"
    >
      {(["he", "en", "ru"] as const).map(code => {
        const current = code === locale;
        const className = `inline-flex min-h-9 items-center rounded-full px-2.5 text-xs font-extrabold ${current ? "bg-[#9ee0df] text-[#16424b]" : "text-[#0b4f5e]"}`;
        if (current) {
          return (
            <span key={code} lang={code} aria-current="true" className={className}>
              {LABELS[code]}
            </span>
          );
        }
        return (
          <Link
            key={code}
            href={trio[code]}
            hrefLang={code}
            lang={code}
            aria-label={ARIA[locale][code]}
            className={className}
          >
            {LABELS[code]}
          </Link>
        );
      })}
    </nav>
  );
}
