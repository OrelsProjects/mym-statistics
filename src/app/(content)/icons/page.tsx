"use client";

import {
  Activity,
  AppWindow,
  Award,
  Backpack,
  BadgeCheck,
  BadgePercent,
  Ban,
  Bed,
  BedDouble,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  Bus,
  Calculator,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Camera,
  CheckCheck,
  CircleDollarSign,
  CircleX,
  Clapperboard,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  Clock,
  Compass,
  Contact,
  CreditCard,
  Cross,
  Database,
  DoorOpen,
  FileCheck,
  FileSearch,
  FileText,
  Film,
  Fish,
  Flag,
  Gem,
  Globe,
  GraduationCap,
  HandHeart,
  Handshake,
  Headphones,
  HeartPulse,
  History,
  Home,
  Hospital,
  Hotel,
  Info,
  KeyRound,
  Landmark,
  Laptop,
  Layers,
  LifeBuoy,
  ListOrdered,
  LocateFixed,
  LogIn,
  Luggage,
  Mail,
  Map,
  MapPin,
  MapPinned,
  Medal,
  MessageCircle,
  MessageSquare,
  Milestone,
  MonitorPlay,
  Moon,
  Mountain,
  Navigation,
  Package,
  Palmtree,
  PartyPopper,
  Phone,
  Plane,
  Play,
  Receipt,
  Recycle,
  RefreshCw,
  Repeat,
  RotateCcw,
  Route,
  ScanSearch,
  School,
  SearchCheck,
  Shield,
  ShieldCheck,
  ShieldPlus,
  Ship,
  Shirt,
  ShoppingBag,
  Smile,
  Sofa,
  Sparkles,
  Stamp,
  Star,
  Stethoscope,
  Sun,
  Tag,
  Ticket,
  TicketPercent,
  Trees,
  Trophy,
  Umbrella,
  Undo2,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  Video,
  Wallet,
  Warehouse,
  Waves,
  Wind,
  Wrench,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { ICON_BANK_COUNTS, ICON_BANK_TOPICS } from "./iconBank";

const LUCIDE_ICONS: Record<string, LucideIcon> = {
  Activity,
  AppWindow,
  Award,
  Backpack,
  BadgeCheck,
  BadgePercent,
  Ban,
  Bed,
  BedDouble,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  Bus,
  Calculator,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Camera,
  CheckCheck,
  CircleDollarSign,
  CircleX,
  Clapperboard,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  Clock,
  Compass,
  Contact,
  CreditCard,
  Cross,
  Database,
  DoorOpen,
  FileCheck,
  FileSearch,
  FileText,
  Film,
  Fish,
  Flag,
  Gem,
  Globe,
  GraduationCap,
  HandHeart,
  Handshake,
  Headphones,
  HeartPulse,
  History,
  Home,
  Hospital,
  Hotel,
  Info,
  KeyRound,
  Landmark,
  Laptop,
  Layers,
  LifeBuoy,
  ListOrdered,
  LocateFixed,
  LogIn,
  Luggage,
  Mail,
  Map,
  MapPin,
  MapPinned,
  Medal,
  MessageCircle,
  MessageSquare,
  Milestone,
  MonitorPlay,
  Moon,
  Mountain,
  Navigation,
  Package,
  Palmtree,
  PartyPopper,
  Phone,
  Plane,
  Play,
  Receipt,
  Recycle,
  RefreshCw,
  Repeat,
  RotateCcw,
  Route,
  ScanSearch,
  School,
  SearchCheck,
  Shield,
  ShieldCheck,
  ShieldPlus,
  Ship,
  Shirt,
  ShoppingBag,
  Smile,
  Sofa,
  Sparkles,
  Stamp,
  Star,
  Stethoscope,
  Sun,
  Tag,
  Ticket,
  TicketPercent,
  Trees,
  Trophy,
  Umbrella,
  Undo2,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  Video,
  Wallet,
  Warehouse,
  Waves,
  Wind,
  Wrench,
  Youtube,
};

export default function IconsPage() {
  const missing = ICON_BANK_TOPICS.flatMap(topic =>
    topic.icons.filter(name => !LUCIDE_ICONS[name]),
  );
  if (missing.length) {
    throw new Error(`Missing lucide icons: ${missing.join(", ")}`);
  }

  return (
    <div dir="rtl" className="w-full max-w-3xl mx-auto pb-8 text-foreground">
      <h1 className="text-2xl font-bold">בנק אייקונים</h1>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
        כל האייקונים לבחירה, מסודרים לפי הנושאים שנמצאו בקישורים בתוך ההודעות.
        {` ${ICON_BANK_COUNTS.linkedTopics} נושאים עם קישור (${ICON_BANK_COUNTS.linkedIcons} אייקונים)`}
        {` ו-${ICON_BANK_COUNTS.noLinkTopics} קבוצות בלי קישור (${ICON_BANK_COUNTS.noLinkIcons} אייקונים). `}
        סה״כ {ICON_BANK_COUNTS.totalIcons} אייקונים, {ICON_BANK_COUNTS.iconsPerTopic} לכל נושא.
        כדי לבחור, אמרו נושא ומספר, למשל «קורסי בסיס 2» או «לינה פרטית 4».
      </p>

      <div className="mt-6 flex flex-col gap-4">
        {ICON_BANK_TOPICS.map(topic => (
          <section
            key={topic.name}
            id={topic.pickLabel}
            className="rounded-2xl border border-border bg-card p-3 sm:p-4"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h2 className="text-base font-semibold">{topic.name}</h2>
              <span className="text-xs text-muted-foreground">
                {topic.templates} תבניות · {topic.titles} שמות
              </span>
            </div>
            {topic.noLink ? (
              <div className="mt-1 text-xs font-medium text-orange-700 dark:text-orange-400">
                אין קישור לנושא בגוף ההודעה
              </div>
            ) : null}
            {topic.note ? (
              <div className="mt-1 text-xs text-muted-foreground" dir="ltr">
                {topic.note}
              </div>
            ) : null}
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
              {topic.icons.map((iconName, index) => {
                const Icon = LUCIDE_ICONS[iconName];
                const number = index + 1;
                const pick = `${topic.pickLabel} ${number}`;
                return (
                  <div
                    key={`${topic.name}-${number}`}
                    className="flex flex-col items-center text-center min-w-0"
                  >
                    <div className="flex h-16 w-16 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-border bg-muted/60 shadow-sm">
                      <Icon
                        className="h-7 w-7"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                    </div>
                    <div className="mt-1.5 text-xs font-semibold leading-tight px-0.5">
                      {pick}
                    </div>
                    <div
                      className="text-[10px] text-muted-foreground leading-tight"
                      dir="ltr"
                    >
                      {iconName}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
