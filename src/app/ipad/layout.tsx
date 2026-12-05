import React from "react";
import type { Metadata } from "next";
import "./ipad.css";
import IpadTapScope from "./IpadTapScope";

/** Presentation version of the agents' catalog, built for the iPad Pro 12.9" (1366×1024 landscape, 1024×1366 portrait). Not indexed. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function IpadLayout({ children }: { children: React.ReactNode }) {
  return (<><IpadTapScope />{children}</>);
}
