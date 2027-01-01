"use client";

import { usePathname, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { NavigationBarItem, BottomBarItems, withWwwOnMessages } from "./_consts";
import { cn } from "../../lib/utils";
import Link from "next/link";
import { useAppSelector } from "../../lib/hooks/redux";
import { NEW_MESSAGE_EVENT } from "@/app/(content)/messages/newMessageEvent";
import { PricelistsSharePanel } from "@/components/pricelists/PricelistsSharePanel";
import { navHrefAllowed, type PermissionMap } from "@/lib/permissions";
import { useSession } from "next-auth/react";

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
  const { data: session } = useSession();
  const { unread, owner } = useUnreadQuotes(!!user);
  const pathname = usePathname();
  const [permState, setPermState] = useState<{ staff: boolean; owner: boolean; permissions: PermissionMap } | null>(null);
  useEffect(() => {
    if (!session?.user) {
      setPermState(null);
      return;
    }
    fetch("/api/user-permissions/me", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d?.permissions) setPermState({ staff: !!d.staff, owner: !!d.owner, permissions: d.permissions });
      })
      .catch(() => {});
  }, [session?.user]);
  // On the messages page, the sochnim (סוכנים) and deepsiam (דיפ סיאם) entries become one WWW button to /.
  const items = useMemo(
    () =>
      withWwwOnMessages(
        BottomBarItems.filter(i => !i.ownerOnly || owner)
          .filter(i => !permState || navHrefAllowed(i.href, permState.permissions, permState.staff, permState.owner || owner))
          .map(i => (owner && i.ownerHref ? { ...i, href: i.ownerHref } : i)),
        pathname,
      ),
    [owner, pathname, permState],
  );
  const [activeItem, setActiveItem] = useState<NavigationBarItem | undefined>(
    items[0],
  );
  const [pricelistsOpen, setPricelistsOpen] = useState(false);
  const onMessages = ((pathname || "").replace(/\/+$/, "") || "/") === "/messages";
  const isPricelistsNav = (item: NavigationBarItem) =>
    item.label === "מחירונים" || item.href === "/prices" || item.href === "/catalog-prices";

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
        className="absolute -left-1.5 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[0.7rem] font-black leading-none text-white"
      >
        {unread > 9 ? "9+" : unread}
      </span>
    ) : null;

  const Item = ({ item, id }: { item: NavigationBarItem; id: string }) => {
    const className = cn(
      "flex shrink-0 items-center justify-center lg:justify-start lg:hover:bg-muted-foreground/20 lg:rounded-lg lg:px-5 lg:py-5 cursor-pointer",
      {
        "lg:bg-muted-foreground/20": isItemActive(item) && !quotesAlert(item),
        "lg:bg-[#7C3AED]/15 lg:hover:bg-[#7C3AED]/20": quotesAlert(item),
        "lg:mx-4 lg:rounded-full lg:border lg:border-[#cbeae8] lg:!bg-[#e3f5f4] lg:hover:!bg-[#d6efee] lg:py-3": !!item.aqua,
      },
    );
    const inner = (
      <div className="flex flex-col lg:flex-row gap-3 4k:gap-5 justify-center items-center">
        <span className="indicator relative">
          {isItemActive(item) ? (
            <item.iconActive className={cn("4k:h-16 4k:w-16", quotesAlert(item) && PURPLE)} />
          ) : (
            <item.icon className={cn("4k:h-16 4k:w-16", quotesAlert(item) && PURPLE)} />
          )}
          <Badge item={item} />
        </span>
        <span className="lg:hidden text-xs leading-4 tracking-tight capitalize -mt-0.5 font-medium text-base-content/75">
          {item.shortLabel ?? item.label}
        </span>
        <span
          className={cn(
            "hidden lg:inline text-lg tracking-tight uppercase font-semibold text-muted-foreground 4k:text-3xl",
            quotesAlert(item) && "text-[#7C3AED]",
            item.aqua && "!text-[#0b4f5e] !font-extrabold tracking-wide",
          )}
        >
          {item.label}
        </span>
      </div>
    );
    const testId = isQuotes(item) ? "quotes-nav" : item.href === "/catalog-prices" || item.href === "/prices" ? "prices-nav" : item.href === "/agent-codes" ? "agent-code-nav" : item.href === "/messages-access" ? "messages-access-nav" : item.href === "/prices?tab=suppliers" ? "suppliers-nav" : undefined;
    if (onMessages && isPricelistsNav(item)) {
      return (
        <button
          type="button"
          className={className}
          data-www={item.aqua ? "1" : undefined}
          data-onboarding-id={id}
          data-testid="prices-nav"
          aria-label="מחירונים"
          aria-haspopup="dialog"
          aria-expanded={pricelistsOpen}
          onClick={() => setPricelistsOpen(true)}
        >
          {inner}
        </button>
      );
    }
    return (
      <Link
        href={item.href}
        className={className}
        data-www={item.aqua ? "1" : undefined}
        key={item.href}
        data-onboarding-id={id}
        data-testid={testId}
      >
        {inner}
      </Link>
    );
  };

  const SideNavigationBar = () => (
    <div
      className={cn(
        "hidden lg:sticky lg:top-0 lg:flex lg:h-full lg:w-72 4k:w-[28rem] z-40 overflow-y-auto overscroll-contain bg-base-200 border-base-content/10 select-none",
        props.className,
      )}
      ref={props.ref}
    >
      <div className="flex min-h-0 w-full flex-col gap-6 4k:gap-8 py-3">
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

  // Tablets (md–lg): a vertical bar fixed along the full height of the right side (RTL).
  // Phones hide this rail and use MessagesPhoneFooter instead.
  const MobileItem = ({ item }: { item: NavigationBarItem }) => {
    const active = isItemActive(item);
    const alert = quotesAlert(item);
    const className = cn(
      "flex min-h-[5.5rem] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl px-0.5 transition-colors",
      active && !alert && "bg-muted-foreground/15",
      alert && "bg-[#7C3AED]/15",
      item.aqua && "mx-1 border border-[#cbeae8] !bg-[#e3f5f4]",
    );
    const inner = (
      <>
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
            "w-full text-center text-xs font-semibold leading-4 tracking-tight text-base-content/75 [overflow-wrap:anywhere]",
            alert && "font-extrabold text-[#7C3AED]",
            item.aqua && "!font-extrabold !text-[#0b4f5e] tracking-wide",
          )}
        >
          {item.shortLabel ?? item.label}
        </span>
      </>
    );
    const testId = isQuotes(item) ? "quotes-nav" : item.href === "/catalog-prices" || item.href === "/prices" ? "prices-nav" : item.href === "/agent-codes" ? "agent-code-nav" : item.href === "/messages-access" ? "messages-access-nav" : item.href === "/prices?tab=suppliers" ? "suppliers-nav" : undefined;
    const aria = isQuotes(item)
      ? alert
        ? `בקשות הצעת מחיר, ${unread} חדשות`
        : "בקשות הצעת מחיר"
      : undefined;
    if (onMessages && isPricelistsNav(item)) {
      return (
        <button
          type="button"
          className={className}
          data-onboarding-id={`navigation-bar-item-${item.label}-mobile`}
          data-testid="prices-nav"
          aria-label="מחירונים"
          aria-haspopup="dialog"
          aria-expanded={pricelistsOpen}
          onClick={() => setPricelistsOpen(true)}
        >
          {inner}
        </button>
      );
    }
    return (
      <Link
        href={item.href}
        className={className}
        data-www={item.aqua ? "1" : undefined}
        data-onboarding-id={`navigation-bar-item-${item.label}-mobile`}
        data-testid={testId}
        aria-label={aria}
      >
        {inner}
      </Link>
    );
  };

  const MobileNavigationBar = () => (
    <nav
      aria-label="ניווט"
      data-testid="mobile-side-nav"
      className="fixed inset-y-0 right-0 z-[60] flex w-[5.5rem] flex-col gap-5 overflow-y-auto overscroll-contain border-l border-base-content/10 bg-base-200 px-1.5 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-[max(env(safe-area-inset-top),0.75rem)] select-none lg:hidden max-md:!hidden"
    >
      {items.map(item => (
        <MobileItem item={item} key={item.href} />
      ))}
    </nav>
  );

  // Phones: the right-hand rail moves into this footer on every staff-shell screen.
  // Tablet (md) and desktop keep MobileNavigationBar / SideNavigationBar unchanged.
  const FooterItem = ({ item }: { item: NavigationBarItem }) => {
    const active = isItemActive(item);
    const alert = quotesAlert(item);
    const className = cn(
      "flex h-14 min-h-11 min-w-11 shrink-0 flex-col items-center justify-center gap-0.5 px-2",
      active && !alert && "bg-muted-foreground/15",
      alert && "bg-[#7C3AED]/15",
      item.aqua && "mx-1 my-1.5 !h-11 rounded-full border border-[#cbeae8] !bg-[#e3f5f4] px-3",
    );
    const inner = (
      <>
        <span className="indicator relative">
          {active ? (
            <item.iconActive className={cn("h-6 w-6", alert && PURPLE)} />
          ) : (
            <item.icon className={cn("h-6 w-6", alert && PURPLE)} />
          )}
          <Badge item={item} />
        </span>
        <span
          className={cn(
            "whitespace-nowrap text-center text-[0.625rem] font-semibold leading-none text-base-content/75",
            alert && "font-extrabold text-[#7C3AED]",
            item.aqua && "!text-xs !font-extrabold !text-[#0b4f5e] tracking-wide",
          )}
        >
          {item.shortLabel ?? item.label}
        </span>
      </>
    );
    const testId = isQuotes(item) ? "quotes-nav" : item.href === "/catalog-prices" || item.href === "/prices" ? "prices-nav" : item.href === "/agent-codes" ? "agent-code-nav" : item.href === "/messages-access" ? "messages-access-nav" : item.href === "/prices?tab=suppliers" ? "suppliers-nav" : undefined;
    const aria = isQuotes(item)
      ? alert
        ? `בקשות הצעת מחיר, ${unread} חדשות`
        : "בקשות הצעת מחיר"
      : item.label;
    if (onMessages && isPricelistsNav(item)) {
      return (
        <button
          type="button"
          className={className}
          data-onboarding-id={`navigation-bar-item-${item.label}-mobile-footer`}
          data-testid="prices-nav"
          aria-label="מחירונים"
          aria-haspopup="dialog"
          aria-expanded={pricelistsOpen}
          title={item.label}
          onClick={() => setPricelistsOpen(true)}
        >
          {inner}
        </button>
      );
    }
    return (
      <Link
        href={item.href}
        className={className}
        data-www={item.aqua ? "1" : undefined}
        data-onboarding-id={`navigation-bar-item-${item.label}-mobile-footer`}
        data-testid={testId}
        aria-label={aria}
        title={item.label}
      >
        {inner}
      </Link>
    );
  };

  const MessagesPhoneFooter = () => (
    <nav
      aria-label="ניווט"
      data-testid="messages-mobile-footer"
      className="fixed inset-x-0 bottom-0 z-[60] hidden w-full flex-col border-t border-base-content/10 bg-base-200 pb-[env(safe-area-inset-bottom)] select-none max-md:!flex"
    >
      <div className="flex h-14 w-full items-stretch">
        <button
          type="button"
          data-testid="footer-new-message"
          aria-label="הודעה חדשה"
          className="hidden h-14 w-14 min-h-11 min-w-11 shrink-0 flex-col items-center justify-center gap-0.5 border-l [.app-shell:has(.messages-app)_&]:flex border-white/25 bg-[#C2410C] px-0.5 text-white active:bg-[#9A3412]"
          onClick={() => window.dispatchEvent(new Event(NEW_MESSAGE_EVENT))}
        >
          <Plus className="h-5 w-5" strokeWidth={2.75} />
          <span className="text-center text-[0.625rem] font-extrabold leading-[0.7rem]">
            הודעה
            <br />
            חדשה
          </span>
        </button>
        <div className="flex h-14 min-w-0 flex-1 overflow-x-auto overscroll-x-contain scrollbar-hide">
          <div className="flex h-full w-max min-w-full items-stretch justify-evenly">
            {items.map(item => (
              <FooterItem item={item} key={item.href} />
            ))}
          </div>
        </div>
      </div>
    </nav>
  );

  return (
    <>
      <SideNavigationBar />
      <MobileNavigationBar />
      <MessagesPhoneFooter />
      {onMessages && <PricelistsSharePanel open={pricelistsOpen} onOpenChange={setPricelistsOpen} owner={owner} />}
    </>
  );
};

export default NavigationBar;
