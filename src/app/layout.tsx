import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import "./globals.css";
import "./theme-dark.css";
import "react-toastify/dist/ReactToastify.css";
import StoreProvider from "../providers/StoreProvider";
import { ThemeProvider } from "../providers/ThemeProvider";
import SessionWrapper from "../providers/SessionWrapper";
import React from "react";
import AuthProvider from "../providers/AuthProvider";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";
import TopLoaderProvider from "../providers/TopLoaderProvider";
import { cn } from "../lib/utils";
import { Poppins } from "../lib/utils/fontUtils";
import { SITE_ORIGIN } from "../lib/agentsSeo";
import { ASSET_VERSION, homeOgImage } from "../lib/defaultOg";
import { getGaMeasurementId } from "../lib/analytics/ga";
import HomeReturnLink from "../components/homeReturn/HomeReturnLink";
import SiteChatLauncher from "../components/siteChat/SiteChatLauncher";
import SiteThemeToggle from "../components/theme/SiteThemeToggle";
import { THEME_BOOT_SCRIPT } from "../lib/theme";

/** Installed-app name and the site name in titles are English "Deep Siam". */
const APP_NAME = "Deep Siam";
const APP_DEFAULT_TITLE = "Deep Siam אילת – מועדון צלילה, אטרקציות וחנות ציוד";
const APP_TITLE_TEMPLATE = "%s | Deep Siam";
const APP_DESCRIPTION = "Deep Siam באילת: קורסי צלילה, צלילות היכרות, השכרת ציוד וחנות ציוד צלילה, לצד קטלוג אטרקציות, לינה ואירועים באילת לסוכנים ולקבוצות.";

interface RootLayoutProps {
  children: React.ReactNode;
  locale: never;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  applicationName: APP_NAME,
  title: {
    default: APP_DEFAULT_TITLE,
    template: APP_TITLE_TEMPLATE,
  },
  description: APP_DESCRIPTION,
  manifest: `/manifest.webmanifest?v=${ASSET_VERSION}`,
  icons: {
    icon: [
      { url: `/favicon.ico?v=${ASSET_VERSION}`, sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: `/favicon.svg?v=${ASSET_VERSION}`, type: "image/svg+xml" },
      { url: `/icons/icon-16.png?v=${ASSET_VERSION}`, sizes: "16x16", type: "image/png" },
      { url: `/icons/icon-32.png?v=${ASSET_VERSION}`, sizes: "32x32", type: "image/png" },
      { url: `/icons/icon-48.png?v=${ASSET_VERSION}`, sizes: "48x48", type: "image/png" },
    ],
    apple: [
      { url: `/apple-touch-icon.png?v=${ASSET_VERSION}`, sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "Deep Siam",
    locale: "he_IL",
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
    images: [homeOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
    images: [homeOgImage],
  },
  verification: {
    google: "XkzpEy6NuyKmUrW9uSxx0v7DrdpG_uJ4XATJUXb6qxY",
  },
};

export const dynamic = "force-dynamic";

export default function Layout({ children }: RootLayoutProps) {
  const gaMeasurementId = getGaMeasurementId();
  const pathname = headers().get("x-pathname") || "";
  const english = pathname === "/en/deepsiam" || pathname.startsWith("/en/deepsiam/");

  return (
    <html lang={english ? "en" : "he"} className="font-montserrat light" dir={english ? "ltr" : "rtl"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content="#FFFFFF" />
      </head>
      <body className={cn("!overscroll-none", Poppins.className)}>
        <ThemeProvider>
        <HomeReturnLink />
        <SiteThemeToggle />
        <SiteChatLauncher />
        <StoreProvider>
          <SessionWrapper>
              <AuthProvider>
                <TopLoaderProvider />
                {children}
                <SpeedInsights />
                <Analytics />
              </AuthProvider>
          </SessionWrapper>
        </StoreProvider>
        </ThemeProvider>
        {gaMeasurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaMeasurementId}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  viewportFit: "cover",
};
