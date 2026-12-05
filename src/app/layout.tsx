import type { Metadata, Viewport } from "next";
import "./globals.css";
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

/** Installed-app name (home-screen icon) stays as the staff know it; page titles and descriptions are Hebrew. */
const APP_NAME = "MyMessages";
const APP_DEFAULT_TITLE = "דיפ סיאם אילת – מועדון צלילה, אטרקציות וחנות ציוד";
const APP_TITLE_TEMPLATE = "%s | דיפ סיאם";
const APP_DESCRIPTION = "דיפ סיאם באילת: קורסי צלילה, צלילות היכרות, השכרת ציוד וחנות ציוד צלילה, לצד קטלוג אטרקציות, לינה ואירועים באילת לסוכנים ולקבוצות.";

interface RootLayoutProps {
  children: React.ReactNode;
  locale: never;
}

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: APP_DEFAULT_TITLE,
    template: APP_TITLE_TEMPLATE,
  },
  description: APP_DESCRIPTION,
  manifest: "/manifest.webmanifest?v=2",
  icons: {
    icon: [
      { url: "/icons/favicon-v2.ico", sizes: "16x16 32x32 48x48 256x256", type: "image/x-icon" },
      { url: "/icons/icon-32-v2.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192-v2.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512-v2.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon-v2.png", sizes: "180x180", type: "image/png" },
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
    siteName: "דיפ סיאם",
    locale: "he_IL",
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
  },
};

export default function Layout({ children }: RootLayoutProps) {
  return (
    <html lang="he" className="font-montserrat light" dir="rtl" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content="#FFFFFF" />
        <meta property="og:image" content="<generated>" />
        <meta property="og:image:type" content="<generated>" />
        <meta property="og:image:width" content="<generated>" />
        <meta property="og:image:height" content="<generated>" />
      </head>
      <body className={cn("!overscroll-none", Poppins.className)}>
        <StoreProvider>
          <SessionWrapper>
            <ThemeProvider>
              <AuthProvider>
                <TopLoaderProvider />
                {children}
                <SpeedInsights />
                <Analytics />
              </AuthProvider>
            </ThemeProvider>
          </SessionWrapper>
        </StoreProvider>
      </body>
    </html>
  );
}

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  viewportFit: "cover",
};
