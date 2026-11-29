export type IconBankTopic = {
  name: string;
  pickLabel: string;
  templates: number;
  titles: number;
  note?: string;
  noLink?: boolean;
  icons: [string, string, string, string, string, string];
};

export const ICON_BANK_TOPICS: IconBankTopic[] = [
  {
    name: "קורסי בסיס",
    pickLabel: "קורסי בסיס",
    templates: 16,
    titles: 13,
    note: "diving-school/basic-courses",
    icons: [
      "GraduationCap",
      "BookOpen",
      "School",
      "Award",
      "Medal",
      "ClipboardCheck",
    ],
  },
  {
    name: "התמחויות",
    pickLabel: "התמחויות",
    templates: 11,
    titles: 10,
    note: "diving-school/specialisations",
    icons: ["BadgeCheck", "Trophy", "Star", "Layers", "Compass", "Moon"],
  },
  {
    name: "צלילות היכרות",
    pickLabel: "צלילות היכרות",
    templates: 2,
    titles: 1,
    note: "Introductory",
    icons: ["HandHeart", "Handshake", "Smile", "Waves", "Fish", "Sparkles"],
  },
  {
    name: "צלילות מודרכות",
    pickLabel: "צלילות מודרכות",
    templates: 4,
    titles: 3,
    note: "guided",
    icons: ["Users", "UserCheck", "Route", "Flag", "Map", "LifeBuoy"],
  },
  {
    name: "צלילות רענון",
    pickLabel: "צלילות רענון",
    templates: 7,
    titles: 5,
    note: "refresh-dives",
    icons: ["RefreshCw", "RotateCcw", "History", "Repeat", "Undo2", "Recycle"],
  },
  {
    name: "ביטוח צלילה",
    pickLabel: "ביטוח צלילה",
    templates: 4,
    titles: 2,
    note: "insurance",
    icons: [
      "Shield",
      "ShieldCheck",
      "ShieldPlus",
      "Umbrella",
      "FileCheck",
      "BadgeCheck",
    ],
  },
  {
    name: "לינת צוללים",
    pickLabel: "לינת צוללים",
    templates: 13,
    titles: 11,
    note: "promotions — לינת צוללים",
    icons: ["Bed", "Home", "KeyRound", "Building2", "DoorOpen", "Luggage"],
  },
  {
    name: "לינה משותפת",
    pickLabel: "לינה משותפת",
    templates: 3,
    titles: 2,
    note: "Accommodation-in-Eilat",
    icons: ["BedDouble", "Users", "Building", "Hotel", "Sofa", "Home"],
  },
  {
    name: "לינה פרטית",
    pickLabel: "לינה פרטית",
    templates: 14,
    titles: 11,
    note: "lina-pratit",
    icons: ["KeyRound", "Trees", "Waves", "Gem", "Building2", "Hotel"],
  },
  {
    name: "תיירות Deep Tours",
    pickLabel: "תיירות Deep Tours",
    templates: 1,
    titles: 1,
    note: "deeptours.co.il",
    icons: ["Palmtree", "Bus", "Mountain", "Camera", "Ticket", "Sun"],
  },
  {
    name: "צלילה בסיני",
    pickLabel: "צלילה בסיני",
    templates: 1,
    titles: 1,
    note: "צלילה-בסיני",
    icons: ["Palmtree", "Plane", "Globe", "Fish", "Waves", "Sun"],
  },
  {
    name: "מיקום המועדון",
    pickLabel: "מיקום המועדון",
    templates: 2,
    titles: 1,
    note: "מפות Google",
    icons: [
      "MapPin",
      "MapPinned",
      "Navigation",
      "LocateFixed",
      "Map",
      "Milestone",
    ],
  },
  {
    name: "סרטוני הדרכה",
    pickLabel: "סרטוני הדרכה",
    templates: 3,
    titles: 3,
    note: "YouTube",
    icons: ["Video", "Play", "Clapperboard", "Film", "MonitorPlay", "Youtube"],
  },
  {
    name: "מחירון",
    pickLabel: "מחירון",
    templates: 3,
    titles: 1,
    note: "#pricelist",
    icons: [
      "Tag",
      "Receipt",
      "Wallet",
      "CircleDollarSign",
      "ListOrdered",
      "Calculator",
    ],
  },
  {
    name: "יומן פעילות",
    pickLabel: "יומן פעילות",
    templates: 3,
    titles: 1,
    note: "calendar",
    icons: [
      "Calendar",
      "CalendarDays",
      "CalendarCheck",
      "CalendarClock",
      "CalendarRange",
      "Clock",
    ],
  },
  {
    name: "קרנות ושוברים",
    pickLabel: "קרנות ושוברים",
    templates: 9,
    titles: 7,
    note: "police-club",
    icons: [
      "Ticket",
      "TicketPercent",
      "BadgePercent",
      "Landmark",
      "CreditCard",
      "BadgeCheck",
    ],
  },
  {
    name: "השכרת ציוד",
    pickLabel: "השכרת ציוד",
    templates: 1,
    titles: 1,
    note: "equipment-for-rent",
    icons: [
      "ShoppingBag",
      "Package",
      "Backpack",
      "Wrench",
      "Warehouse",
      "Shirt",
    ],
  },
  {
    name: "רישום ו-DiveDesk",
    pickLabel: "רישום ו-DiveDesk",
    templates: 4,
    titles: 4,
    note: "deepsiam.club / scubacloud",
    icons: [
      "ClipboardList",
      "LogIn",
      "UserPlus",
      "Laptop",
      "AppWindow",
      "Database",
    ],
  },
  {
    name: "אימות הסמכה",
    pickLabel: "אימות הסמכה",
    templates: 3,
    titles: 2,
    note: "tdisdi.com/cert-search",
    icons: [
      "SearchCheck",
      "ScanSearch",
      "FileSearch",
      "Stamp",
      "BadgeCheck",
      "ClipboardCheck",
    ],
  },
  {
    name: "רופאי צלילה",
    pickLabel: "רופאי צלילה",
    templates: 1,
    titles: 1,
    note: "רשימת-רופאי-צלילה",
    icons: [
      "Stethoscope",
      "HeartPulse",
      "Hospital",
      "ClipboardPlus",
      "Activity",
      "Cross",
    ],
  },
  {
    name: "אתר המועדון",
    pickLabel: "אתר המועדון",
    templates: 2,
    titles: 1,
    note: "deepsiam.co.il",
    icons: ["Home", "Globe", "Phone", "Info", "Building", "Landmark"],
  },
  {
    name: "גיבוש עובדים",
    pickLabel: "גיבוש עובדים",
    templates: 1,
    titles: 1,
    note: "sochnim.net",
    icons: [
      "Users",
      "PartyPopper",
      "Briefcase",
      "Handshake",
      "Building2",
      "Smile",
    ],
  },
  {
    name: "אנשי קשר (בלי קישור)",
    pickLabel: "אנשי קשר",
    templates: 24,
    titles: 17,
    noLink: true,
    icons: [
      "Phone",
      "Contact",
      "UserRound",
      "MessageCircle",
      "Mail",
      "Headphones",
    ],
  },
  {
    name: "שנירקול (בלי קישור)",
    pickLabel: "שנירקול",
    templates: 5,
    titles: 2,
    noLink: true,
    icons: ["Waves", "Wind", "Ship", "Fish", "LifeBuoy", "Sun"],
  },
  {
    name: "לינה (בלי קישור)",
    pickLabel: "לינה",
    templates: 5,
    titles: 4,
    noLink: true,
    icons: ["Bed", "FileText", "KeyRound", "Home", "Hotel", "MessageSquare"],
  },
  {
    name: "תפעול (בלי קישור)",
    pickLabel: "תפעול",
    templates: 5,
    titles: 4,
    noLink: true,
    icons: [
      "Ban",
      "CircleX",
      "CheckCheck",
      "FileText",
      "MessageSquare",
      "Info",
    ],
  },
  {
    name: "תוכן בלי קישור",
    pickLabel: "תוכן בלי קישור",
    templates: 25,
    titles: 23,
    noLink: true,
    icons: [
      "FileText",
      "BookOpen",
      "Waves",
      "Award",
      "Info",
      "MessageSquare",
    ],
  },
];

export const ICON_BANK_COUNTS = {
  topics: ICON_BANK_TOPICS.length,
  linkedTopics: ICON_BANK_TOPICS.filter(topic => !topic.noLink).length,
  noLinkTopics: ICON_BANK_TOPICS.filter(topic => topic.noLink).length,
  iconsPerTopic: 6,
  totalIcons: ICON_BANK_TOPICS.length * 6,
  linkedIcons:
    ICON_BANK_TOPICS.filter(topic => !topic.noLink).length * 6,
  noLinkIcons: ICON_BANK_TOPICS.filter(topic => topic.noLink).length * 6,
} as const;

export type TopicHue = {
  from: string;
  mid: string;
  to: string;
  accent: string;
  glyph: string;
};

const SOFT_INK: Pick<TopicHue, "accent" | "glyph"> = {
  accent: "#1E293B",
  glyph: "#1E293B",
};

export const TOPIC_SLUGS: Record<string, string> = {
  "קורסי בסיס": "basic-courses",
  "התמחויות": "specialties",
  "צלילות היכרות": "intro-dives",
  "צלילות מודרכות": "guided-dives",
  "צלילות רענון": "refresh-dives",
  "ביטוח צלילה": "insurance",
  "לינת צוללים": "diver-lodging",
  "לינה משותפת": "shared-lodging",
  "לינה פרטית": "private-lodging",
  "תיירות Deep Tours": "deep-tours",
  "צלילה בסיני": "sinai",
  "מיקום המועדון": "club-location",
  "סרטוני הדרכה": "training-videos",
  "מחירון": "pricelist",
  "יומן פעילות": "activity-calendar",
  "קרנות ושוברים": "vouchers",
  "השכרת ציוד": "equipment-rental",
  "רישום ו-DiveDesk": "divedesk",
  "אימות הסמכה": "cert-verify",
  "רופאי צלילה": "dive-doctors",
  "אתר המועדון": "club-site",
  "גיבוש עובדים": "staff-event",
  "אנשי קשר (בלי קישור)": "contacts",
  "שנירקול (בלי קישור)": "snorkel",
  "לינה (בלי קישור)": "lodging-nolink",
  "תפעול (בלי קישור)": "ops",
  "תוכן בלי קישור": "unlinked-content",
};

export const TOPIC_HUES: Record<string, TopicHue> = {
  "basic-courses": { from: "#93C5FD", mid: "#A5B4FC", to: "#C4B5FD", ...SOFT_INK },
  "specialties": { from: "#A5B4FC", mid: "#C4B5FD", to: "#DDD6FE", ...SOFT_INK },
  "intro-dives": { from: "#5EEAD4", mid: "#99F6E4", to: "#A7F3D0", ...SOFT_INK },
  "guided-dives": { from: "#7DD3FC", mid: "#67E8F9", to: "#BAE6FD", ...SOFT_INK },
  "refresh-dives": { from: "#6EE7B7", mid: "#A7F3D0", to: "#BBF7D0", ...SOFT_INK },
  "insurance": { from: "#93C5FD", mid: "#BFDBFE", to: "#DBEAFE", ...SOFT_INK },
  "diver-lodging": { from: "#93C5FD", mid: "#BAE6FD", to: "#DBEAFE", ...SOFT_INK },
  "shared-lodging": { from: "#C4B5FD", mid: "#DDD6FE", to: "#E9D5FF", ...SOFT_INK },
  "private-lodging": { from: "#FDBA74", mid: "#FED7AA", to: "#FDE68A", ...SOFT_INK },
  "deep-tours": { from: "#5EEAD4", mid: "#99F6E4", to: "#FDE68A", ...SOFT_INK },
  "sinai": { from: "#FCD34D", mid: "#FDE68A", to: "#FEF3C7", ...SOFT_INK },
  "club-location": { from: "#FB7185", mid: "#FDA4AF", to: "#FECDD3", ...SOFT_INK },
  "training-videos": { from: "#FCA5A5", mid: "#FECACA", to: "#FEE2E2", ...SOFT_INK },
  "pricelist": { from: "#FCD34D", mid: "#FDE68A", to: "#FEF3C7", ...SOFT_INK },
  "activity-calendar": { from: "#A5B4FC", mid: "#C7D2FE", to: "#E0E7FF", ...SOFT_INK },
  "vouchers": { from: "#FBBF24", mid: "#FCD34D", to: "#FDE68A", ...SOFT_INK },
  "equipment-rental": { from: "#5EEAD4", mid: "#99F6E4", to: "#CCFBF1", ...SOFT_INK },
  "divedesk": { from: "#93C5FD", mid: "#BFDBFE", to: "#DBEAFE", ...SOFT_INK },
  "cert-verify": { from: "#6EE7B7", mid: "#A7F3D0", to: "#D1FAE5", ...SOFT_INK },
  "dive-doctors": { from: "#F9A8D4", mid: "#FBCFE8", to: "#FCE7F3", ...SOFT_INK },
  "club-site": { from: "#93C5FD", mid: "#BFDBFE", to: "#DBEAFE", ...SOFT_INK },
  "staff-event": { from: "#F9A8D4", mid: "#FBCFE8", to: "#FCE7F3", ...SOFT_INK },
  "contacts": { from: "#CBD5E1", mid: "#E2E8F0", to: "#F1F5F9", ...SOFT_INK },
  "snorkel": { from: "#67E8F9", mid: "#A5F3FC", to: "#CFFAFE", ...SOFT_INK },
  "lodging-nolink": { from: "#FDBA74", mid: "#FED7AA", to: "#FFEDD5", ...SOFT_INK },
  "ops": { from: "#FCA5A5", mid: "#FECACA", to: "#FEE2E2", ...SOFT_INK },
  "unlinked-content": { from: "#CBD5E1", mid: "#E2E8F0", to: "#F1F5F9", ...SOFT_INK },
};

const ICON_ID_RE = /^icon:([a-z0-9-]+):([A-Za-z0-9]+)$/;
const ICON_ID_SHORT_RE = /^icon:([A-Za-z0-9]+)$/;

export function getTopicSlug(topic: IconBankTopic): string {
  return TOPIC_SLUGS[topic.name];
}

export function getTopicHue(topic: IconBankTopic): TopicHue {
  return TOPIC_HUES[getTopicSlug(topic)];
}

export function getTopicBySlug(slug: string): IconBankTopic | undefined {
  return ICON_BANK_TOPICS.find(topic => TOPIC_SLUGS[topic.name] === slug);
}

export function encodeIconId(slug: string, iconName: string): string {
  return `icon:${slug}:${iconName}`;
}

export type ParsedIconId = {
  slug: string | null;
  iconName: string;
};

export function parseIconId(value: string | null | undefined): ParsedIconId | null {
  if (!value) return null;
  const full = value.match(ICON_ID_RE);
  if (full) return { slug: full[1], iconName: full[2] };
  const short = value.match(ICON_ID_SHORT_RE);
  if (short) return { slug: null, iconName: short[1] };
  return null;
}

export function resolveIconSelection(value: string | null | undefined): {
  topic: IconBankTopic;
  slug: string;
  iconName: string;
  hue: TopicHue;
} | null {
  const parsed = parseIconId(value);
  if (!parsed) return null;
  let topic = parsed.slug ? getTopicBySlug(parsed.slug) : undefined;
  if (!topic || !topic.icons.includes(parsed.iconName)) {
    topic = ICON_BANK_TOPICS.find(item => item.icons.includes(parsed.iconName));
  }
  if (!topic) return null;
  const slug = getTopicSlug(topic);
  const hue = TOPIC_HUES[slug];
  if (!hue) return null;
  return { topic, slug, iconName: parsed.iconName, hue };
}

/** Used for new or legacy tiles that do not yet have an icon id. */
export const DEFAULT_ICON_ID = encodeIconId("unlinked-content", "FileText");

export function resolveIconSelectionOrDefault(value: string | null | undefined) {
  return resolveIconSelection(value) ?? resolveIconSelection(DEFAULT_ICON_ID)!;
}

export const TILE_LABELS: Record<string, string> = {
  "basic-courses": "קורסי בסיס",
  "specialties": "התמחויות",
  "intro-dives": "היכרות",
  "guided-dives": "מודרכות",
  "refresh-dives": "רענון",
  "insurance": "ביטוח",
  "diver-lodging": "לינת צוללים",
  "shared-lodging": "לינה משותפת",
  "private-lodging": "לינה פרטית",
  "deep-tours": "תיירות",
  "sinai": "צלילה בסיני",
  "club-location": "מיקום",
  "training-videos": "סרטונים",
  "pricelist": "מחירון",
  "activity-calendar": "יומן",
  "vouchers": "קרנות",
  "equipment-rental": "השכרה",
  "divedesk": "רישום",
  "cert-verify": "אימות",
  "dive-doctors": "רופאים",
  "club-site": "אתר המועדון",
  "staff-event": "גיבוש",
  "contacts": "אנשי קשר",
  "snorkel": "שנירקול",
  "lodging-nolink": "לינה",
  "ops": "תפעול",
  "unlinked-content": "תוכן",
};

export function getTileLabel(topicOrSlug: IconBankTopic | string): string {
  const slug = typeof topicOrSlug === "string" ? topicOrSlug : getTopicSlug(topicOrSlug);
  return TILE_LABELS[slug] || (typeof topicOrSlug === "string" ? topicOrSlug : topicOrSlug.pickLabel);
}

/** Very pale per-tile pastels (Tailwind 50/100). Glyphs use a darker shade of the same hue for contrast. */
export const TILE_PASTELS: TopicHue[] = [
  { from: "#EFF6FF", mid: "#DBEAFE", to: "#F0F9FF", accent: "#1E40AF", glyph: "#1E40AF" }, // blue
  { from: "#F0FDF4", mid: "#DCFCE7", to: "#ECFDF5", accent: "#166534", glyph: "#166534" }, // green
  { from: "#FFF7ED", mid: "#FFEDD5", to: "#FFFBEB", accent: "#C2410C", glyph: "#C2410C" }, // orange
  { from: "#FAF5FF", mid: "#F3E8FF", to: "#F5F3FF", accent: "#6D28D9", glyph: "#6D28D9" }, // purple
  { from: "#FDF2F8", mid: "#FCE7F3", to: "#FFF1F2", accent: "#BE185D", glyph: "#BE185D" }, // pink
  { from: "#FEFCE8", mid: "#FEF9C3", to: "#FFFBEB", accent: "#A16207", glyph: "#A16207" }, // yellow
];

export function getTilePastel(index: number): TopicHue {
  const palette = TILE_PASTELS;
  return palette[((index % palette.length) + palette.length) % palette.length];
}
