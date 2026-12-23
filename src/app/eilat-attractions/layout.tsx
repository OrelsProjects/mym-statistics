import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "אטרקציות באילת" },
};

export default function EilatAttractionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
