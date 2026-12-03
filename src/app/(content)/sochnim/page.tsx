import React from "react";
import { HomeView } from "./pages";
import { applyConsumerPrices } from "@/lib/catalogPrices/server";

export const revalidate = 300;

/** Agents' catalog home: copied from the public sochnim.net site. */
export default async function SochnimHome() {
  await applyConsumerPrices();
  return <HomeView />;
}
