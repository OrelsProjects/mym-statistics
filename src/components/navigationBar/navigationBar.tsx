"use client";

import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import { NavigationBarItem, BottomBarItems } from "./_consts";
import { cn } from "../../lib/utils";
import Link from "next/link";

interface NavigationBar {
  ref?: React.RefObject<HTMLDivElement>;
  className?: string;
}

const NavigationBar: React.FC<NavigationBar> = ({ ...props }) => {
  const [items] = useState([...BottomBarItems]);
  const [activeItem, setActiveItem] = useState<NavigationBarItem | undefined>(
    items[0],
  );

  const pathname = usePathname();

  useEffect(() => {
    setActiveItem(items.find(i => pathname.includes(i.href)));
  }, [pathname]);

  const isItemActive = (item: NavigationBarItem) =>
    item.href === activeItem?.href;

  const Item = ({ item, id }: { item: NavigationBarItem; id: string }) => (
    <Link
      href={item.href}
      className={cn(
        "flex-1 flex items-center justify-center lg:justify-start lg:hover:bg-muted-foreground/20  lg:rounded-lg lg:p-4 cursor-pointer",
        {
          "lg:bg-muted-foreground/20": isItemActive(item),
        },
      )}
      key={item.href}
      // data-onboarding-id={`navigation-bar-item-${item.label}`}
      data-onboarding-id={id}
    >
      <div className="flex flex-col lg:flex-row gap-2 4k:gap-4 justify-center items-center">
        <span className="indicator">
          {isItemActive(item) ? (
            <item.iconActive className="4k:h-16 4k:w-16" />
          ) : (
            <item.icon className="4k:h-16 4k:w-16" />
          )}
        </span>
        <span className="lg:hidden text-[0.7rem] leading-3 tracking-tight capitalize -mt-0.5 font-medium text-base-content/75">
          {item.label}
        </span>
        <span className="hidden lg:inline tracking-tight uppercase font-semibold text-muted-foreground  4k:text-2xl">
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
    return (
      <Link
        href={item.href}
        className={cn(
          "flex min-h-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 transition-colors",
          active && "bg-muted-foreground/15",
        )}
        data-onboarding-id={`navigation-bar-item-${item.label}-mobile`}
      >
        <span className="indicator">
          {active ? <item.iconActive /> : <item.icon />}
        </span>
        <span className="w-full text-center text-[0.62rem] font-medium leading-[0.75rem] tracking-tight text-base-content/75 [overflow-wrap:anywhere]">
          {item.label}
        </span>
      </Link>
    );
  };

  const MobileNavigationBar = () => (
    <nav
      aria-label="ניווט"
      data-testid="mobile-side-nav"
      className="fixed inset-y-0 right-0 z-[60] flex w-[4.25rem] flex-col overflow-y-auto border-l border-base-content/10 bg-base-200 px-1 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-[max(env(safe-area-inset-top),0.5rem)] select-none lg:hidden"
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
