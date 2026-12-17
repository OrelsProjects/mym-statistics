import { ElementType } from "react";
import { IoStatsChartOutline, IoStatsChart, IoCalendarOutline, IoCalendar, IoCalendarNumberOutline, IoCalendarNumber, IoPricetagsOutline, IoPricetags, IoGlobeOutline, IoGlobe, IoWaterOutline, IoWater, IoDocumentTextOutline, IoDocumentText, IoKeyOutline, IoKey, IoShieldCheckmarkOutline, IoShieldCheckmark, IoStorefrontOutline, IoStorefront, IoCheckboxOutline, IoCheckbox } from "react-icons/io5";

import { FaRegEnvelope } from "react-icons/fa";
import { FaEnvelope } from "react-icons/fa6";
import { FaRegFolder } from "react-icons/fa6";
import { FaFolder } from "react-icons/fa";
import { cn } from "../../lib/utils";

export interface NavigationBarItem {
  icon: ElementType;
  iconActive: ElementType;
  label: "סטטיסטיקות" | "הודעות" | "תיקיות" | "פעילות" | "יומן" | "משימות" | "מחירונים" | "ספקים" | "sochnim" | "deepsiam" | "בקשות הצעת מחיר" | "הצעות מחיר" | "קוד סוכן" | "הרשאות הודעות" | "WWW";
  href: string;
  shortLabel?: string;
  ownerOnly?: boolean;
  /** when the owner is signed in, the tab goes here instead of href */
  ownerHref?: string;
  /** light-aqua pill with dark-teal text (the WWW button on /messages) */
  aqua?: boolean;
}

const classNameInActive =
  "w-8 h-8 4k:w-16 4k:h-16 fill-muted-foreground/40 text-muted-foreground/40";
const classNameActive = "w-8 h-8 4k:w-16 4k:h-16 fill-muted-foreground";

export const BottomBarItems: NavigationBarItem[] = [
  {
    icon: ({ className }: { className?: string }) => (
      <FaRegEnvelope className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <FaEnvelope className={cn(classNameActive, className)} />
    ),
    label: "הודעות",
    href: "/messages",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoShieldCheckmarkOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoShieldCheckmark className={cn(classNameActive, className)} />
    ),
    label: "הרשאות הודעות",
    shortLabel: "הרשאות",
    href: "/messages-access",
    ownerOnly: true,
  },
  {
    icon: ({ className }: { className?: string }) => (
      <FaRegFolder className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <FaFolder className={cn(classNameActive, className)} />
    ),
    label: "תיקיות",
    href: "/folders",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoStatsChartOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoStatsChart className={cn(classNameActive, className)} />
    ),
    label: "סטטיסטיקות",
    href: "/statistics",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoCalendarOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoCalendar className={cn(classNameActive, className)} />
    ),
    label: "פעילות",
    href: "/activity",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoCalendarNumberOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoCalendarNumber className={cn(classNameActive, className)} />
    ),
    label: "יומן",
    href: "/calendar",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoCheckboxOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoCheckbox className={cn(classNameActive, className)} />
    ),
    label: "משימות",
    href: "/diary",
    ownerOnly: true,
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoPricetagsOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoPricetags className={cn(classNameActive, className)} />
    ),
    label: "מחירונים",
    href: "/prices",
    ownerHref: "/catalog-prices",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoStorefrontOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoStorefront className={cn(classNameActive, className)} />
    ),
    label: "ספקים",
    href: "/prices?tab=suppliers",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoKeyOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoKey className={cn(classNameActive, className)} />
    ),
    label: "קוד סוכן",
    href: "/agent-codes",
    ownerOnly: true,
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoDocumentTextOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoDocumentText className={cn(classNameActive, className)} />
    ),
    label: "בקשות הצעת מחיר",
    shortLabel: "בקשות",
    href: "/package-quotes",
    ownerOnly: true,
  },
  {
    icon: ({ className }: { className?: string }) => (
      <FaRegFolder className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <FaFolder className={cn(classNameActive, className)} />
    ),
    label: "הצעות מחיר",
    shortLabel: "הצעות",
    href: "/quotes",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoGlobeOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoGlobe className={cn(classNameActive, className)} />
    ),
    label: "sochnim",
    href: "/sochnim",
  },
  {
    icon: ({ className }: { className?: string }) => (
      <IoWaterOutline className={cn(classNameInActive, className)} />
    ),
    iconActive: ({ className }: { className?: string }) => (
      <IoWater className={cn(classNameActive, className)} />
    ),
    label: "deepsiam",
    href: "/deepsiam",
  },
];

/** Messages page only: replaces the sochnim and deepsiam entries with one WWW button to the main landing page (/). */
export const WwwItem: NavigationBarItem = {
  icon: ({ className }: { className?: string }) => (
    <IoGlobeOutline className={cn("w-8 h-8 4k:w-16 4k:h-16 text-[#0b4f5e]", className)} />
  ),
  iconActive: ({ className }: { className?: string }) => (
    <IoGlobe className={cn("w-8 h-8 4k:w-16 4k:h-16 text-[#0b4f5e]", className)} />
  ),
  label: "WWW",
  href: "/",
  aqua: true,
};

export function withWwwOnMessages(items: NavigationBarItem[], pathname: string | null | undefined): NavigationBarItem[] {
  const path = (pathname || "").replace(/\/+$/, "") || "/";
  if (path !== "/messages") return items;
  const out: NavigationBarItem[] = [];
  let placed = false;
  for (const i of items) {
    if (i.href === "/sochnim" || i.href === "/deepsiam") {
      if (!placed) {
        out.push(WwwItem);
        placed = true;
      }
      continue;
    }
    out.push(i);
  }
  if (!placed) out.push(WwwItem);
  return out;
}
