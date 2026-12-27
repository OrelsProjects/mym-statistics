import Link from "next/link";
import { languageCounterpart } from "@/lib/deepsiamEnPaths";

const LABELS = { he: "עברית", en: "English", ru: "Русский" } as const;
const ARIA = {
  he: { he: "עברית", en: "מעבר לאנגלית", ru: "מעבר לרוסית" },
  en: { he: "Switch to Hebrew", en: "English", ru: "Switch to Russian" },
  ru: { he: "Перейти на иврит", en: "Перейти на английский", ru: "Русский" },
} as const;

function CombinedEnglishFlag() {
  return (
    <svg className="ds-flag" viewBox="0 0 60 60" aria-hidden="true">
      <defs>
        <clipPath id="ds-flag-circle"><circle cx="30" cy="30" r="29" /></clipPath>
        <clipPath id="ds-flag-uk"><polygon points="0,0 60,0 0,60" /></clipPath>
        <clipPath id="ds-flag-us"><polygon points="60,0 60,60 0,60" /></clipPath>
      </defs>
      <g clipPath="url(#ds-flag-circle)">
        <g clipPath="url(#ds-flag-uk)">
          <rect width="60" height="60" fill="#012169" />
          <path d="M0,0 L60,60 M60,0 L0,60" stroke="#fff" strokeWidth="12" />
          <path d="M0,0 L60,60" stroke="#C8102E" strokeWidth="4" />
          <path d="M60,0 L0,60" stroke="#C8102E" strokeWidth="4" />
          <path d="M30,0 V60 M0,30 H60" stroke="#fff" strokeWidth="20" />
          <path d="M30,0 V60 M0,30 H60" stroke="#C8102E" strokeWidth="12" />
        </g>
        <g clipPath="url(#ds-flag-us)">
          <rect width="60" height="60" fill="#fff" />
          <g fill="#B22234">
            <rect y="0" width="60" height="4.62" /><rect y="9.23" width="60" height="4.62" /><rect y="18.46" width="60" height="4.62" />
            <rect y="27.69" width="60" height="4.62" /><rect y="36.92" width="60" height="4.62" /><rect y="46.15" width="60" height="4.62" /><rect y="55.38" width="60" height="4.62" />
          </g>
          <rect width="27" height="32.3" fill="#3C3B6E" />
          <g fill="#fff">
            <circle cx="4.5" cy="4.5" r="1.5" /><circle cx="13.5" cy="4.5" r="1.5" /><circle cx="22.5" cy="4.5" r="1.5" />
            <circle cx="9" cy="10.8" r="1.5" /><circle cx="18" cy="10.8" r="1.5" />
            <circle cx="4.5" cy="17" r="1.5" /><circle cx="13.5" cy="17" r="1.5" /><circle cx="22.5" cy="17" r="1.5" />
            <circle cx="9" cy="23.2" r="1.5" /><circle cx="18" cy="23.2" r="1.5" />
            <circle cx="4.5" cy="29" r="1.5" /><circle cx="13.5" cy="29" r="1.5" /><circle cx="22.5" cy="29" r="1.5" />
          </g>
        </g>
        <line x1="60" y1="0" x2="0" y2="60" stroke="#fff" strokeWidth="2.2" />
      </g>
      <circle cx="30" cy="30" r="29" fill="none" stroke="#cbeae8" strokeWidth="2" />
    </svg>
  );
}

function IsraelFlag() {
  return (
    <svg className="ds-flag" viewBox="0 0 60 60" aria-hidden="true">
      <defs>
        <clipPath id="ds-flag-il"><circle cx="30" cy="30" r="29" /></clipPath>
      </defs>
      <g clipPath="url(#ds-flag-il)">
        <rect width="60" height="60" fill="#fff" />
        <rect y="8" width="60" height="8" fill="#0038b8" />
        <rect y="44" width="60" height="8" fill="#0038b8" />
        <polygon points="30,18 38.5,33 21.5,33" fill="none" stroke="#0038b8" strokeWidth="2.2" />
        <polygon points="30,42 21.5,27 38.5,27" fill="none" stroke="#0038b8" strokeWidth="2.2" />
      </g>
      <circle cx="30" cy="30" r="29" fill="none" stroke="#cbeae8" strokeWidth="2" />
    </svg>
  );
}

function RussiaFlag() {
  return (
    <svg className="ds-flag" viewBox="0 0 60 60" aria-hidden="true">
      <defs>
        <clipPath id="ds-flag-ru"><circle cx="30" cy="30" r="29" /></clipPath>
      </defs>
      <g clipPath="url(#ds-flag-ru)">
        <rect width="60" height="20" fill="#fff" />
        <rect y="20" width="60" height="20" fill="#0039a6" />
        <rect y="40" width="60" height="20" fill="#d52b1e" />
      </g>
      <circle cx="30" cy="30" r="29" fill="none" stroke="#cbeae8" strokeWidth="2" />
    </svg>
  );
}

function FlagIcon({ code }: { code: "he" | "en" | "ru" }) {
  if (code === "he") return <IsraelFlag />;
  if (code === "ru") return <RussiaFlag />;
  return <CombinedEnglishFlag />;
}

/** Hebrew / English / Russian switch to the exact counterpart page. Hidden when no translated page exists. */
export function LanguageSwitch({
  path,
  locale,
  appearance = "text",
}: {
  path: string;
  locale: "he" | "en" | "ru";
  appearance?: "text" | "flag";
}) {
  const trio = languageCounterpart(path);
  if (!trio) return null;
  if (appearance === "flag") {
    return (
      <nav
        aria-label={locale === "he" ? "בחירת שפה" : locale === "ru" ? "Выбор языка" : "Language"}
        data-testid="deepsiam-lang-switch"
        className="inline-flex items-center gap-1"
      >
        {(["he", "en", "ru"] as const).map(code => {
          if (code === locale) {
            return (
              <span key={code} className="ds-iconbtn ds-flagbtn" aria-current="true" lang={code}>
                <FlagIcon code={code} />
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
              className="ds-iconbtn ds-flagbtn"
            >
              <FlagIcon code={code} />
            </Link>
          );
        })}
      </nav>
    );
  }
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
