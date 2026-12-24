import type { Metadata } from "next";
import { publicCourseCalendar } from "@/lib/welcomeChat/courseCalendar";
import { deepsiamCanonical } from "@/lib/agentsSeo";
import { homeOgImage } from "@/lib/defaultOg";
import CourseCalendar from "./CourseCalendar";

export const dynamic = "force-dynamic";

const TITLE = "יומן קורסים ופעילות | Deep Siam אילת";
const DESCRIPTION = "יומן הקורסים של Deep Siam בחוף אלמוג, אילת: לוחצים על יום כדי לראות מה קורה בו, ועל קורס כדי לראות פרטים ולהירשם.";

export function generateMetadata(): Metadata {
  const canonical = deepsiamCanonical("/deepsiam/calendar");
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    robots: { index: true, follow: true },
    alternates: { canonical },
    openGraph: { title: { absolute: TITLE }, description: DESCRIPTION, url: canonical, locale: "he_IL", siteName: "Deep Siam", type: "website", images: [homeOgImage] },
    twitter: { card: "summary_large_image", title: { absolute: TITLE }, description: DESCRIPTION, images: [homeOgImage] },
  };
}

/** Public Deep Siam course calendar. Does not replace the staff /calendar page. */
export default async function DeepSiamCalendarPage() {
  const now = new Date();
  const data = await publicCourseCalendar(now);
  return <CourseCalendar todayIso={data.today} nowIso={now.toISOString()} events={data.ev} synced={data.synced} />;
}
