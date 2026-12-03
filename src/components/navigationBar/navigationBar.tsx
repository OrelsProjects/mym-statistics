"use client";

import { usePathname, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { NavigationBarItem, BottomBarItems } from "./_consts";
import { cn } from "../../lib/utils";
import Link from "next/link";
import { useAppSelector } from "../../lib/hooks/redux";

interface NavigationBar {
  ref?: React.RefObject<HTMLDivElement>;
  className?: string;
}

const PURPLE = "fill-[#7C3AED] text-[#7C3AED]";

/** Owner-only unread count for quote requests: poll every 45s, on focus, and when a request is opened. */
function useUnreadQuotes(enabled: boolean) {
  const [unread, setUnread] = useState(0);
  const [owner, setOwner] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/package-quotes/unread", { cache: "no-store" });
      if (r.status === 401 || r.status === 403) {
        setOwner(false);
        setUnread(0);
        return;
      }
      if (!r.ok) return;
      const d = await r.json();
      setOwner(true);
      if (typeof d.unread === "number") setUnread(d.unread);
    } catch {
      /* keep last known count */
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setOwner(false);
      setUnread(0);
      return;
    }
    load();
    const id = setInterval(load, 45_000);
    const onFocus = () => load();
    const onVis = () => {
      if (document.visibilityState === "visible") load();
    };
    const onEvent = (e: Event) => {
      const n = (e as CustomEvent).detail;
      if (typeof n === "number") setUnread(n);
      else load();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("package-quotes-unread", onEvent);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("package-quotes-unread", onEvent);
    };
  }, [enabled, load]);

  return { unread, owner, reload: load };
}

const NavigationBar: React.FC<NavigationBar> = ({ ...props }) => {
  const { user } = useAppSelector(state => state.auth);
  const { unread, owner } = useUnreadQuotes(!!user);
  const items = useMemo(
    () =>
      BottomBarItems.filter(i => !i.ownerOnly || owner).map(i =>
        owner && i.ownerHref ? { ...i, href: i.ownerHref } : i,
      ),
    [owner],
  );
  const [activeItem, setActiveItem] = useState<NavigationBarItem | undefined>(
    items[0],
  );

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = searchParams?.get("tab");

  useEffect(() => {
    setActiveItem(
      items.find(i => {
        if (i.href === "/prices?tab=suppliers") return pathname === "/prices" && tab === "suppliers";
        if ((i.href === "/prices" || i.href === "/catalog-prices") && pathname === "/prices" && tab === "suppliers") return false;
        return pathname === i.href || pathname.startsWith(i.href + "/") || (pathname.includes(i.href) && i.href !== "/prices" && i.href !== "/catalog-prices");
      }),
    );
  }, [pathname, tab, items]);

  const isItemActive = (item: NavigationBarItem) =>
    item.href === activeItem?.href;
  const isQuotes = (item: NavigationBarItem) => item.href === "/package-quotes";
  const quotesAlert = (item: NavigationBarItem) => isQuotes(item) && unread > 0;

  const Badge = ({ item }: { item: NavigationBarItem }) =>
    quotesAlert(item) ? (
      <span
        data-testid="quotes-unread-badge"
        className="absolute -left-1.5 -top-1 flex h-[1.05rem] min-w-[1.05rem] items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[0.62rem] font-black leading-none text-white"
      >
        {unread > 9 ? "9+" : unread}
      </span>
    ) : null;

  const Item = ({ item, id }: { item: NavigationBarItem; id: string }) => (
    <Link
      href={item.href}
      className={cn(
        "flex-1 flex items-center justify-center lg:justify-start lg:hover:bg-muted-foreground/20  lg:rounded-lg lg:p-4 cursor-pointer",
        {
          "lg:bg-muted-foreground/20": isItemActive(item) && !quotesAlert(item),
          "lg:bg-[#7C3AED]/15 lg:hover:bg-[#7C3AED]/20": quotesAlert(item),
        },
      )}
      key={item.href}
      data-onboarding-id={id}
      data-testid={isQuotes(item) ? "quotes-nav" : item.href === "/catalog-prices" || item.href === "/prices" ? "prices-nav" : item.href === "/agent-codes" ? "agent-code-nav" : item.href === "/messages-access" ? "messages-access-nav" : item.href === "/prices?tab=suppliers" ? "suppliers-nav" : undefined}
    >
      <div className="flex flex-col lg:flex-row gap-2 4k:gap-4 justify-center items-center">
        <span className="indicator relative">
          {isItemActive(item) ? (
            <item.iconActive className={cn("4k:h-16 4k:w-16", quotesAlert(item) && PURPLE)} />
          ) : (
            <item.icon className={cn("4k:h-16 4k:w-16", quotesAlert(item) && PURPLE)} />
          )}
          <Badge item={item} />
        </span>
        <span className="lg:hidden text-[0.7rem] leading-3 tracking-tight capitalize -mt-0.5 font-medium text-base-content/75">
          {item.shortLabel ?? item.label}
        </span>
        <span
          className={cn(
            "hidden lg:inline tracking-tight uppercase font-semibold text-muted-foreground  4k:text-2xl",
            quotesAlert(item) && "text-[#7C3AED]",
          )}
        >
          {item.label}
        </span>
      </div>
    </Link>
  );

  const SideNavigationBar = () => (
    <div
      className={cn(
        "hidden lg:sticky lg:top-0 lg:flex lg:h-full lg:w-60 4k:w-[24rem] z-40 bg-base-200 border-base-content/10 select-none",
        props.className,
      )}
      ref={props.ref}
    >
      <div className="flex h-full min-h-0 w-full flex-col gap-2 4k:gap-4">
        {items.map(item => (
          <Item
            item={item}
            key={item.href}
            id={`navigation-bar-item-${item.label}`}
          />
        ))}
      </div>
    </div>
  );

  // Phones: a vertical bar fixed along the full height of the right side (RTL).
  const MobileItem = ({ item }: { item: NavigationBarItem }) => {
    const active = isItemActive(item);
    const alert = quotesAlert(item);
    return (
      <Link
        href={item.href}
        className={cn(
          "flex min-h-[4.25rem] shrink-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 transition-colors",
          active && !alert && "bg-muted-foreground/15",
          alert && "bg-[#7C3AED]/15",
        )}
        data-onboarding-id={`navigation-bar-item-${item.label}-mobile`}
        data-testid={isQuotes(item) ? "quotes-nav" : item.href === "/catalog-prices" || item.href === "/prices" ? "prices-nav" : item.href === "/agent-codes" ? "agent-code-nav" : item.href === "/messages-access" ? "messages-access-nav" : item.href === "/prices?tab=suppliers" ? "suppliers-nav" : undefined}
        aria-label={
          isQuotes(item)
            ? alert
              ? `בקשות הצעת מחיר, ${unread} חדשות`
              : "בקשות הצעת מחיר"
            : undefined
        }
      >
        <span className="indicator relative">
          {active ? (
            <item.iconActive className={alert ? PURPLE : undefined} />
          ) : (
            <item.icon className={alert ? PURPLE : undefined} />
          )}
          <Badge item={item} />
        </span>
        <span
          className={cn(
            "w-full text-center text-[0.62rem] font-medium leading-[0.75rem] tracking-tight text-base-content/75 [overflow-wrap:anywhere]",
            alert && "font-extrabold text-[#7C3AED]",
          )}
        >
          {item.shortLabel ?? item.label}
        </span>
      </Link>
    );
  };

  const MobileNavigationBar = () => (
    <nav
      aria-label="ניווט"
      data-testid="mobile-side-nav"
      className="fixed inset-y-0 right-0 z-[60] flex w-[4.25rem] flex-col gap-2 overflow-y-auto overscroll-contain border-l border-base-content/10 bg-base-200 px-1 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-[max(env(safe-area-inset-top),0.5rem)] select-none lg:hidden"
    >
      {items.map(item => (
        <MobileItem item={item} key={item.href} />
      ))}
    </nav>
  );

  return (
    <>
      <SideNavigationBar />
      <MobileNavigationBar />
    </>
  );
};

export default NavigationBar;
