/** Catalog products retired from Eilat Attractions. Kept out of JSON and filtered again at runtime. */
export const RETIRED_CATALOG_ITEM_IDS = ["dt6352", "dt4991"] as const;
export const RETIRED_CATALOG_ITEM_ID_SET = new Set<string>(RETIRED_CATALOG_ITEM_IDS);

export const SNORKEL_GEAR_SET_ID = "dt6541";
export const SNORKEL_GEAR_SET_CONSUMER = 45;
export const SNORKEL_GEAR_SET_PRICE = `₪${SNORKEL_GEAR_SET_CONSUMER}.00`;

export const RED_CANYON_JEEP_HIKE_ID = "dt6337";
export const RED_CANYON_JEEP_HIKE_CONSUMER = 210;
export const RED_CANYON_JEEP_HIKE_PRICE = `₪${RED_CANYON_JEEP_HIKE_CONSUMER}.00`;

export function isRetiredCatalogItem(id?: string | null): boolean {
  return !!id && RETIRED_CATALOG_ITEM_ID_SET.has(id);
}
