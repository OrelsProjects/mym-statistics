/** Hebrew remaining-spots copy for a SCUBACLOUD slot. Null means the source had no count. */
export function remainingSpotsLabel(free: number | null | undefined): string | null {
  if (free == null || !Number.isFinite(free) || free < 0) return null;
  if (free === 0) return "אין מקומות";
  if (free === 1) return "מקום אחרון";
  return "נותרו " + free + " מקומות";
}

/** Plenty of seats vs the last one or two. */
export function remainingSpotsTone(free: number | null | undefined): "plenty" | "low" | "none" | null {
  if (free == null || !Number.isFinite(free) || free < 0) return null;
  if (free === 0) return "none";
  if (free <= 2) return "low";
  return "plenty";
}
