"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { type ThemeProviderProps } from "next-themes/dist/types";
import { isIpadPath } from "@/lib/theme";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  const pathname = usePathname();
  const ipad = isIpadPath(pathname);
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="theme"
      disableTransitionOnChange
      {...props}
      forcedTheme={ipad ? "light" : props.forcedTheme}
    >
      {children}
    </NextThemesProvider>
  );
}
