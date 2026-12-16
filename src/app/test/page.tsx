import type { Metadata } from "next";
import { removedItemIds } from "@/lib/removedCatalogItems.server";
import { HOME_CANONICAL, HOME_DESCRIPTION, HOME_TITLE, homeSearch } from "@/lib/homePage";
import { FreshHome } from "./FreshHome";

/** Design preview of the public homepage. Kept out of search so it never competes with `/`. */
export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  robots: { index: false, follow: false },
  alternates: { canonical: HOME_CANONICAL },
  icons: {
    icon: [
      { url: "/favicon-360.svg", type: "image/svg+xml" },
      { url: "/favicon-360.png", sizes: "96x96", type: "image/png" },
    ],
  },
};

export default async function TestHome({ searchParams }: { searchParams?: { q?: string | string[] } }) {
  const raw = searchParams?.q;
  const query = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const removed = await removedItemIds();
  return <FreshHome search={homeSearch(query, removed)} removed={removed} />;
}
