import { notFound } from "next/navigation";
import { PathView } from "../pages";

// ~1,500 pages: rendered on first visit and then cached, instead of all at build time.
export const dynamicParams = true;
export const revalidate = false;
export function generateStaticParams() {
  return [];
}

export default function DeepSiamPath({ params }: { params: { slug: string[] } }) {
  const path = "/deepsiam/" + params.slug.map(decodeURIComponent).join("/");
  const view = PathView({ path });
  if (!view) notFound();
  return view;
}
