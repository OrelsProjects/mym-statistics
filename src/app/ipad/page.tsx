import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CATALOG_SHARE_TOKEN } from "@/app/(content)/sochnim/catalog";

/** Short door to the iPad presentation catalog. Same public token as /c/<token>. */
export const metadata: Metadata = {
  applicationName: "הסוכנים",
  title: { absolute: "אתר סוכנים – תצוגת אייפד" },
  robots: { index: false, follow: false },
};

export default function IpadIndex() {
  redirect(`/ipad/${CATALOG_SHARE_TOKEN}`);
}
