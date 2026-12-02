/**
 * Small hand-made gazetteer of well-known places around Eilat and the southern Arava (approximate public coordinates).
 * A product gets a place ONLY when one of these names appears in its own title, short text, specs or map field.
 * Anything else is shown as "ללא מיקום" and is never guessed.
 */
export interface Place { id: string; label: string; lat: number; lng: number; area?: boolean; re: RegExp }

export const PLACES: Place[] = [
  { id: "obs", label: "המצפה התת־ימי", lat: 29.5036, lng: 34.9176, re: /מצפה התת|מצפה תת|coral b/i },
  { id: "dolph", label: "ריף הדולפינים", lat: 29.5297, lng: 34.9417, re: /דולפינים/ },
  { id: "moshe", label: "סלע משה", lat: 29.5005, lng: 34.9143, re: /סלע משה/ },
  { id: "coral", label: "חוף אלמוג", lat: 29.5085, lng: 34.9203, re: /חוף אלמוג|שמורת האלמוגים/ },
  { id: "taba", label: "טאבה", lat: 29.4917, lng: 34.9025, re: /טאבה/ },
  { id: "tzfachot", label: "הר צפחות", lat: 29.5352, lng: 34.9186, re: /צפחות/ },
  { id: "yehoshafat", label: "הר יהושפט", lat: 29.5335, lng: 34.9065, re: /יהושפט/ },
  { id: "gishron", label: "נחל גשרון", lat: 29.5455, lng: 34.9045, re: /גשרון/ },
  { id: "shlomo", label: "נחל שלמה", lat: 29.5178, lng: 34.8985, re: /נחל שלמה/ },
  { id: "shahamon", label: "הר שחמון", lat: 29.5655, lng: 34.9125, re: /שחמון/ },
  { id: "flamingo", label: "בריכות הפלמינגו", lat: 29.5745, lng: 34.9655, re: /פלמינגו/ },
  { id: "netafim", label: "עין נטפים", lat: 29.5845, lng: 34.8725, re: /עין נטפים/ },
  { id: "roded", label: "נחל רודד", lat: 29.6085, lng: 34.9235, re: /רודד/ },
  { id: "shehoret", label: "קניון שחורת", lat: 29.6095, lng: 34.9485, re: /שחורת/ },
  { id: "amram", label: "עמודי עמרם", lat: 29.6555, lng: 34.9475, re: /עמרם/ },
  { id: "red", label: "הקניון האדום", lat: 29.6815, lng: 34.8665, re: /קניון האדום|קניון אדום/ },
  { id: "timna", label: "פארק תמנע", lat: 29.7855, lng: 34.9855, re: /תמנע/ },
  { id: "lotan", label: "קיבוץ לוטן", lat: 29.9875, lng: 35.0875, re: /לוטן/ },
  // whole regions: drawn as a light circle, labelled as an area
  { id: "arava", label: "הערבה הדרומית (אזור)", lat: 29.78, lng: 35.02, area: true, re: /ערבה/ },
  { id: "mountains", label: "הרי אילת (אזור)", lat: 29.575, lng: 34.905, area: true, re: /הרי אילת/ },
];
export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map(p => [p.id, p]));

/** first (most specific) place named in the text, or null. Whole-region names are not used for sea activities (a boat "with a view of the Eilat mountains" is not in the mountains). */
export function placeOf(text: string, interests: string[] = []): string | null {
  const sea = interests.includes("marine");
  for (const p of PLACES) {
    if (p.area && sea) continue;
    if (p.re.test(text)) return p.id;
  }
  return null;
}
