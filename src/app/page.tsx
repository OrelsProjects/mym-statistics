import type { Metadata } from "next";
import { unstable_noStore as noStore } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth/authOptions";
import { rootPathForSession } from "@/lib/rootDestination";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: { absolute: "אתר סוכנים | הסוכנים" },
  robots: { index: false, follow: false },
};

/**
 * The site root is cookie-aware and must not be cached across users:
 * staff/owner (Google /login session with userId) go to the admin home;
 * everyone else — including agents with only an agent-code session — goes
 * to the public agents catalog.
 */
export default async function Home() {
  noStore();
  const session = await getServerSession(authOptions);
  redirect(rootPathForSession(session));
}
