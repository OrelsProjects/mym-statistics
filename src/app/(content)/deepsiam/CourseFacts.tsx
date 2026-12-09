import { Award, Bed, Calendar, Gauge, Gift, MapPin, Repeat, Shield } from "lucide-react";
import factsById from "./data/course-facts.json";

export type CourseFactIcon = "calendar" | "gauge" | "certificate" | "repeat" | "bed" | "gift" | "shield" | "sites";

export interface CourseFact {
  icon: CourseFactIcon;
  title: string;
  subtitle: string;
}

const ICONS: Record<CourseFactIcon, typeof Calendar> = {
  calendar: Calendar,
  gauge: Gauge,
  certificate: Award,
  repeat: Repeat,
  bed: Bed,
  gift: Gift,
  shield: Shield,
  sites: MapPin,
};

export function courseFactsOf(id: string): CourseFact[] {
  const rows = (factsById as Record<string, CourseFact[] | undefined>)[id];
  if (!rows?.length) return [];
  return rows.filter(f => ICONS[f.icon] && f.title && f.subtitle);
}

/** Key facts for a diving course: light card, two columns of white tiles, icon at the top-right. */
export function CourseFacts({ facts }: { facts: CourseFact[] }) {
  if (facts.length < 2) return null;
  return (
    <section aria-label="פרטי הקורס" className="rounded-[1.5rem] bg-[#F1F5F9] p-2.5 ring-1 ring-[#E2E8F0] sm:p-3">
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        {facts.map(fact => {
          const Icon = ICONS[fact.icon];
          return (
            <div
              key={`${fact.icon}-${fact.title}`}
              className="flex min-h-[5.25rem] flex-col rounded-2xl bg-white px-3 py-2.5 text-right shadow-[0_2px_10px_rgba(15,23,42,0.05)] ring-1 ring-[#00B2DD]/25"
            >
              <Icon className="mb-1.5 h-5 w-5 self-start text-[#00B2DD]" strokeWidth={1.75} aria-hidden />
              <p className="text-base font-extrabold leading-tight text-[#0F172A]">{fact.title}</p>
              <p className={fact.subtitle.length > 36 ? "mt-0.5 text-[0.68rem] font-medium leading-tight text-[#64748B] [overflow-wrap:anywhere]" : "mt-0.5 text-xs font-medium leading-snug text-[#64748B]"}>{fact.subtitle}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
