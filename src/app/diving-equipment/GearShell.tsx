import Link from "next/link";
import { Rubik } from "next/font/google";
import { AccessControls } from "@/components/agent/AgentCircle";
import { DiscountWhoLink } from "@/app/(content)/deepsiam/DiscountWhoLink";
import { ATTRACTIONS_PATH, DIVING_PATH, LODGING_PATH, PHONE_HREF, WHATSAPP_HREF } from "@/lib/homePage";
import { GEAR_NAME, GEAR_PATH, groupPath, type GearCard, type GearGroup } from "@/lib/gearSite";
import "./gear.css";

const rubik = Rubik({
  subsets: ["hebrew", "latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-rubik",
});

function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#fff" d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.32 4.94L2 22l5.39-1.41a10.1 10.1 0 004.65 1.12h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.94c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.12.11-1.81-.11-.41-.14-.95-.31-1.63-.61-2.87-1.24-4.74-4.13-4.88-4.32-.14-.19-1.16-1.54-1.16-2.94s.73-2.08 1-2.37c.24-.27.64-.39.86-.39h.62c.2 0 .46-.07.72.55.27.66.93 2.28 1.01 2.45.08.17.14.37.03.59-.1.22-.16.36-.31.55-.16.19-.33.42-.47.56-.16.16-.32.33-.14.64.19.31.83 1.37 1.78 2.22 1.22 1.09 2.25 1.43 2.57 1.59.31.16.5.13.68-.08.19-.22.76-.88.96-1.18.2-.31.4-.25.68-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.34.08.13.08.73-.16 1.41z" />
    </svg>
  );
}

export function MaskIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9.5c0-1.4 1-2.5 2.4-2.5h13.2C20 7 21 8.1 21 9.5v2.2c0 2.9-2.2 4.8-4.8 4.8h-1.4c-1.2 0-1.9-.6-2.8-1.6-.9 1-1.6 1.6-2.8 1.6H7.8C5.2 16.5 3 14.6 3 11.7V9.5Z" />
      <path d="M18.5 7V4.5a1.5 1.5 0 0 1 3 0V14" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="cart-ico" fill="currentColor">
      <path d="M33.9,28.21H16.17a4.15,4.15,0,0,1-3.93-3.15l-3-13.55a2,2,0,0,0-1.8-1.44H2.31a.84.84,0,0,1-.84-.84v-.5a.83.83,0,0,1,.84-.84H7.43A4.15,4.15,0,0,1,11.36,11l3,13.55A2,2,0,0,0,16.17,26H33.9a.84.84,0,0,1,.84.84v.5A.85.85,0,0,1,33.9,28.21Z" />
      <path d="M18.25,30.78A1.77,1.77,0,1,1,16.48,29,1.77,1.77,0,0,1,18.25,30.78Z" />
      <path d="M34,30.78A1.77,1.77,0,1,1,32.28,29,1.76,1.76,0,0,1,34,30.78Z" />
      <path d="M18.67,24.62a3,3,0,0,1-2.84-2.3l-1.72-8.08A1.83,1.83,0,0,1,16,11.94H36.31a1.55,1.55,0,0,1,1.56,2.21l-2.95,8.26a3.59,3.59,0,0,1-3.15,2.21Z" />
    </svg>
  );
}

export function GearShell({ children, current }: { children: React.ReactNode; current?: string }) {
  return (
    <div className={`gear ${rubik.variable}`} dir="rtl">
      <header className="gear-nav">
        <Link className="gear-brand" href={GEAR_PATH}>
          <span className="gear-mark" aria-hidden="true"><MaskIcon /></span>
          <span className="gear-brand-name">{GEAR_NAME}</span>
        </Link>
        <nav className="gear-links" aria-label="ניווט">
          <Link href="/">ראשי</Link>
          <Link href={DIVING_PATH}>צלילה</Link>
          <Link href={ATTRACTIONS_PATH}>אטרקציות</Link>
          <Link href={LODGING_PATH}>לינה</Link>
          <Link className="on" href={GEAR_PATH} aria-current={current ? undefined : "page"}>ציוד צלילה</Link>
        </nav>
        <div className="gear-end">
          <div className="gear-social">
            <a className="ico" href={PHONE_HREF} aria-label="התקשר 054-244-4505" title="054-244-4505"><PhoneIcon /></a>
            <a className="ico wa" href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" aria-label="וואטסאפ" title="וואטסאפ"><WhatsAppIcon /></a>
          </div>
          <div className="gear-auth">
            <AccessControls tone="pills" />
          </div>
        </div>
      </header>
      {children}
      <nav className="gear-cross" aria-label="אתרים נוספים">
        <Link href="/">אטרקציות באילת 360</Link>
        <Link href={DIVING_PATH}>מועדון צלילה דיפ סיאם</Link>
        <Link href={ATTRACTIONS_PATH}>אטרקציות באילת</Link>
        <Link href={LODGING_PATH}>לינה באילת</Link>
      </nav>
      <footer className="gear-foot">
        <span>ציוד צלילה · דיפ סיאם</span>
        <span><a href={PHONE_HREF}>054-2444505</a></span>
        <span>חוף אלמוג, אילת</span>
      </footer>
    </div>
  );
}

export function GearProduct({ card, eager }: { card: GearCard; eager?: boolean }) {
  return (
    <article className="gp" data-testid="gear-product">
      <Link className="gp-link" href={card.detailHref}>
        <span className="gp-photo">
          {card.image ? (
            <img src={card.image} alt={`${card.name} – ציוד צלילה`} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : "auto"} />
          ) : (
            <span className="gp-ph" aria-hidden="true"><MaskIcon /></span>
          )}
        </span>
        <span className="gp-body">
          <h3>{card.name}</h3>
          <span className="gp-short">{card.short}</span>
        </span>
      </Link>
      <div className="gp-foot">
        {card.price ? (
          <span className="gp-price">
            <span className="gp-main" dir="ltr">{card.price}</span>
            {card.discount && (
              <span className="gp-disc" data-testid="discount-price">
                <span className="gp-disc-label">זכאי הנחה</span>
                <DiscountWhoLink />
                <span className="gp-disc-val" dir="ltr">{card.discount}</span>
              </span>
            )}
          </span>
        ) : (
          <span className="gp-noprice">לפרטי מחיר: 054-2444505</span>
        )}
        <a
          className="gp-buy"
          href={card.buyHref}
          target="_blank"
          rel="noopener noreferrer"
          title="לרכישה"
          aria-label={`לרכישה: ${card.name}`}
          data-testid="cart-link"
        >
          <CartIcon />
          לרכישה
        </a>
      </div>
    </article>
  );
}

export function GroupTile({ group, image, count, eager }: { group: GearGroup; image: string | null; count: number; eager?: boolean }) {
  return (
    <Link className={`gt${group.rental ? " gt-rent" : ""}`} href={groupPath(group)} data-testid="gear-group">
      <span className="gt-photo">
        {image ? <img src={image} alt={`${group.title} – ציוד צלילה באילת`} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : "auto"} /> : <span className="gp-ph" aria-hidden="true"><MaskIcon /></span>}
      </span>
      <span className="gt-body">
        <span className="gt-title">{group.title}</span>
        <span className="gt-blurb">{group.blurb}</span>
        <span className="gt-count">{group.rental ? `${count} אפשרויות השכרה` : `${count} מוצרים`}</span>
      </span>
    </Link>
  );
}
