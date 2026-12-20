import type { MetadataRoute } from "next";
import { ASSET_VERSION } from "@/lib/defaultOg";

const icon = (src: string) => `${src}?v=${ASSET_VERSION}`;

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "אילת 360",
    short_name: "אילת 360",
    description: "אטרקציות באילת 360 – צלילה, אטרקציות ולינה",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#FFFFFF",
    icons: [
      {
        src: icon("/icons/icon-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: icon("/icons/icon-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: icon("/icons/icon-192-maskable.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: icon("/icons/icon-512-maskable.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
