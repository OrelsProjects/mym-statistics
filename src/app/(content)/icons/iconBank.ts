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

const THIN_WHITE: Pick<TopicHue, "accent" | "glyph"> = {
  accent: "#FFFFFF",
  glyph: "#FFFFFF",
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
  "basic-courses": { from: "#1D4ED8", mid: "#2563EB", to: "#7C3AED", ...THIN_WHITE },
  "specialties": { from: "#312E81", mid: "#4338CA", to: "#6366F1", ...THIN_WHITE },
  "intro-dives": { from: "#0F766E", mid: "#14B8A6", to: "#5EEAD4", ...THIN_WHITE },
  "guided-dives": { from: "#075985", mid: "#0284C7", to: "#38BDF8", ...THIN_WHITE },
  "refresh-dives": { from: "#047857", mid: "#10B981", to: "#6EE7B7", ...THIN_WHITE },
  "insurance": { from: "#1E3A8A", mid: "#2563EB", to: "#60A5FA", ...THIN_WHITE },
  "diver-lodging": { from: "#1D4ED8", mid: "#3B82F6", to: "#93C5FD", ...THIN_WHITE },
  "shared-lodging": { from: "#6D28D9", mid: "#8B5CF6", to: "#C4B5FD", ...THIN_WHITE },
  "private-lodging": { from: "#C2410C", mid: "#EA580C", to: "#FB923C", ...THIN_WHITE },
  "deep-tours": { from: "#115E59", mid: "#0F766E", to: "#D97706", ...THIN_WHITE },
  "sinai": { from: "#B45309", mid: "#D97706", to: "#FBBF24", ...THIN_WHITE },
  "club-location": { from: "#9F1239", mid: "#E11D48", to: "#FB7185", ...THIN_WHITE },
  "training-videos": { from: "#7F1D1D", mid: "#DC2626", to: "#F87171", ...THIN_WHITE },
  "pricelist": { from: "#92400E", mid: "#D97706", to: "#FBBF24", ...THIN_WHITE },
  "activity-calendar": { from: "#3730A3", mid: "#6366F1", to: "#A5B4FC", ...THIN_WHITE },
  "vouchers": { from: "#78350F", mid: "#B45309", to: "#F59E0B", ...THIN_WHITE },
  "equipment-rental": { from: "#134E4A", mid: "#0F766E", to: "#2DD4BF", ...THIN_WHITE },
  "divedesk": { from: "#1E40AF", mid: "#3B82F6", to: "#93C5FD", ...THIN_WHITE },
  "cert-verify": { from: "#065F46", mid: "#059669", to: "#34D399", ...THIN_WHITE },
  "dive-doctors": { from: "#9F1239", mid: "#DB2777", to: "#F9A8D4", ...THIN_WHITE },
  "club-site": { from: "#1E3A8A", mid: "#1D4ED8", to: "#60A5FA", ...THIN_WHITE },
  "staff-event": { from: "#9D174D", mid: "#DB2777", to: "#F472B6", ...THIN_WHITE },
  "contacts": { from: "#334155", mid: "#475569", to: "#94A3B8", ...THIN_WHITE },
  "snorkel": { from: "#0E7490", mid: "#06B6D4", to: "#67E8F9", ...THIN_WHITE },
  "lodging-nolink": { from: "#9A3412", mid: "#EA580C", to: "#FDBA74", ...THIN_WHITE },
  "ops": { from: "#7F1D1D", mid: "#B91C1C", to: "#FCA5A5", ...THIN_WHITE },
  "unlinked-content": { from: "#334155", mid: "#64748B", to: "#CBD5E1", ...THIN_WHITE },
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
