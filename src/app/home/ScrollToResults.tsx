"use client";

import { useEffect } from "react";

/** After a search submission, bring the result list into view without moving the empty homepage. */
export function ScrollToResults({ query }: { query: string }) {
  useEffect(() => {
    if (!query) return;
    document.getElementById("search-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [query]);
  return null;
}
