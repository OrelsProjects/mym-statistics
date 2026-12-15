import { SITE_ORIGIN } from "@/lib/agentsSeo";

/** Static homepage share image. WhatsApp wants a fast JPEG, not a generated route. */
export const HOME_OG_PATH = "/og/home-1200x630.jpg";
export const HOME_OG_URL = `${SITE_ORIGIN}${HOME_OG_PATH}`;
export const HOME_OG_ALT = "אילת — צלילה, אטרקציות ולינה";

export const homeOgImage = {
  url: HOME_OG_URL,
  width: 1200,
  height: 630,
  alt: HOME_OG_ALT,
  type: "image/jpeg" as const,
};
