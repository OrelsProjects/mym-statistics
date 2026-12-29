/**
 * English visitor wording mapped onto the Hebrew site facts the chat already uses.
 * The extra Hebrew terms are only for retrieval and intent matching; replies stay in English.
 */

const PAIRS: Array<[RegExp, string]> = [
  [/\bintro(?:ductory)?\s+dives?\b|\bdiscover scuba\b|\btry dive\b/i, "צלילת היכרות"],
  [/\bguided\s+dives?\b/i, "צלילה מודרכת"],
  [/\brefresher\s+dives?\b|\brefresh(?:er)?\s+dive\b/i, "צלילת רענון"],
  [/\bopen water\b|\b1-star\b|\bone star\b/i, "כוכב 1"],
  [/\badvanced(?: open water)?\b|\b2-star\b/i, "כוכב שני"],
  [/\b1\s*\+\s*2\b/i, "כוכב 1+2"],
  [/\bdeep(?: diver)?(?: specialty)?\b/i, "התמחות עומק"],
  [/\bnavigation(?: specialty)?\b/i, "התמחות ניווט"],
  [/\bbuoyancy(?: specialty)?\b/i, "התמחות איזון"],
  [/\bwreck(?: specialty)?\b/i, "התמחות ספינות טרופות"],
  [/\bnight(?: diving)?(?: specialty)?\b/i, "התמחות לילה"],
  [/\brescue(?: diver)?\b/i, "קורס צולל הצלה"],
  [/\bscooter(?: specialty)?\b/i, "התמחות סקוטרים"],
  [/\bsidemount\b/i, "התמחות סיידמאונט"],
  [/\bdry suit\b|\bdrysuit\b/i, "קורס חליפה יבשה"],
  [/\bnitrox\b/i, "קורס נייטרוקס"],
  [/\bdivemaster\b|\bdive master\b/i, "קורס דייבמאסטר"],
  [/\bassistant instructor\b/i, "קורס עוזר מדריך"],
  [/\binstructor course\b/i, "קורס מדריכים"],
  [/\bclosed circuit\b|\bccr\b|\brebreather\b/i, "קורס מערכת סגורה"],
  [/\btechnical diving\b|\bintro to tech\b/i, "קורס טכני"],
  [/\bfreediv/i, "צלילה חופשית"],
  [/\bequipment rental\b|\brent(?:al)? (?:scuba )?equipment\b|\brent(?:ing)? gear\b/i, "השכרת ציוד"],
  [/\bscuba equipment\b|\bdiving equipment\b|\bdive gear\b/i, "ציוד צלילה"],
  [/\bmasks?\b/i, "מסכות"],
  [/\bfins?\b/i, "סנפירים"],
  [/\b(?:diving |dive )?suits?\b|\bwetsuits?\b/i, "חליפות"],
  [/\bbcd\b|\bbuoyancy compensator\b/i, "מאזן"],
  [/\bregulators?\b/i, "וסת"],
  [/\bdive computers?\b/i, "מחשב צלילה"],
  [/\bboots?\b/i, "נעלי צלילה"],
  [/\bcentral park\b/i, "סנטרל פארק"],
  [/\brakefet\b/i, "רקפת"],
  [/\bagas\b/i, "אגס"],
  [/\bdiver lodging\b|\bdivers'? lodging\b/i, "לינת צוללים"],
  [/\blodging\b|\baccommodation\b|\bstay\b/i, "לינה"],
  [/\binsurance\b/i, "ביטוח"],
  [/\bjeep\b|\bjee?p tour\b/i, "טיול ג'יפים"],
  [/\bwhere\b|\baddress\b|\blocation\b/i, "איפה כתובת"],
  [/\bhow much\b|\bprice\b|\bcost\b/i, "כמה מחיר עולה"],
  [/\bwhen\b|\bdates?\b|\bschedule\b/i, "מתי מועד"],
  [/\bavailable\b|\bavailability\b|\bspace\b|\bfree\b/i, "יש מקום פנוי זמינות"],
  [/\btoday\b/i, "היום"],
  [/\btomorrow\b/i, "מחר"],
  [/\bcourse\b|\bspecialt/i, "קורס התמחות"],
];

/** Append Hebrew retrieval terms for an English question, without changing the visitor's words. */
export function expandEnglishQuery(question: string): string {
  const extra: string[] = [];
  for (const [pattern, hebrew] of PAIRS) {
    if (pattern.test(question) && !extra.includes(hebrew)) extra.push(hebrew);
  }
  return extra.length ? `${question} ${extra.join(" ")}` : question;
}

export function looksEnglish(text: string): boolean {
  return /[A-Za-z]{3,}/.test(text) && !/[\u0590-\u05FF]/.test(text);
}
