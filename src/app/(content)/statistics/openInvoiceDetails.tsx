"use client";

import { useEffect, useId, useRef, useState } from "react";
import axios from "axios";
import { Loader2, X } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import type {
  DeepDesertDebtor,
  DeepDesertDebtorDetails,
  DeepDesertDebtorDetailsResponse,
} from "@/lib/scubacloud/types";

function formatInvoiceAmountIls(amount: number): string {
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function Field({ label, value, ltr = false }: { label: string; value?: string | null; ltr?: boolean }) {
  if (!value) return null;
  return (
    <div className="min-w-0 rounded-2xl border border-[#F1DDBF] bg-white px-3 py-2">
      <p className="text-xs font-bold text-[#8A6A4F]">{label}</p>
      <p className="mt-0.5 break-words text-sm font-extrabold text-[#0F172A]" dir={ltr ? "ltr" : undefined}>
        {value}
      </p>
    </div>
  );
}

function fallbackDetails(debtor: DeepDesertDebtor): DeepDesertDebtorDetails {
  return {
    id: debtor.id,
    customerName: debtor.customerName,
    invoiceDate: debtor.invoiceDate,
    amountToPay: debtor.amountToPay,
    invoiceNumber: debtor.invoiceNumber || null,
    accountNumber: debtor.id || null,
    items: null,
    customerArrived: null,
    agent: null,
    lastUpdated: null,
    gross: null,
    discounts: null,
    vat: null,
    paid: null,
    notes: null,
    balance: formatInvoiceAmountIls(debtor.amountToPay),
    status: "פתוח",
    lineItems: [],
    extraFields: [],
    documentUrl: null,
    documentLabel: null,
    source: "receivables-row",
  };
}

export function OpenInvoiceDetailsDialog({
  debtor,
  open,
  onOpenChange,
}: {
  debtor: DeepDesertDebtor | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const titleId = useId();
  const [details, setDetails] = useState<DeepDesertDebtorDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!open || !debtor) {
      setDetails(null);
      setError(null);
      setLoading(false);
      return;
    }
    const current = ++requestId.current;
    setDetails(fallbackDetails(debtor));
    setError(null);
    setLoading(true);
    void axios
      .get<DeepDesertDebtorDetailsResponse>(
        `/api/statistics/debtors/${encodeURIComponent(debtor.id)}?_ts=${Date.now()}`,
        { headers: { "Cache-Control": "no-store", Pragma: "no-cache" }, timeout: 55_000 },
      )
      .then(res => {
        if (requestId.current !== current) return;
        if (res.data.details) {
          setDetails(res.data.details);
          setError(res.data.error || null);
        } else {
          setError(res.data.error || "לא ניתן לטעון את פרטי החשבונית כרגע. נסו שוב.");
        }
      })
      .catch(() => {
        if (requestId.current !== current) return;
        setError("לא ניתן לטעון את פרטי החשבונית כרגע. מוצגים הפרטים שכבר הופיעו ברשימה.");
      })
      .finally(() => {
        if (requestId.current === current) setLoading(false);
      });
  }, [open, debtor]);

  const shown = details || (debtor ? fallbackDetails(debtor) : null);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-[#3F2A1D]/35 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          dir="rtl"
          aria-labelledby={titleId}
          className="fixed left-1/2 top-1/2 z-[80] flex max-h-[min(92vh,820px)] w-[min(94vw,560px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-[#EBD3AE] bg-[#FFFBF5] shadow-xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#F1DDBF] bg-[#FDF1DC] px-4 py-3 md:px-5">
            <div className="min-w-0">
              <DialogPrimitive.Title id={titleId} className="text-lg font-extrabold text-[#7C2D12] md:text-xl">
                פרטי החשבונית
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-sm font-medium text-[#8A6A4F]">
                {shown?.customerName || "חשבונית פתוחה"}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F1DDBF] bg-white text-[#7C2D12] transition hover:bg-[#FDF1DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
              aria-label="סגירה"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-5">
            {shown ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Field label="שם מלא" value={shown.customerName} />
                  <Field label="מספר חשבון" value={shown.accountNumber} ltr />
                  <Field label="חשבונית מס" value={shown.invoiceNumber} />
                  <Field label="סטטוס" value={shown.status} />
                  <Field label="תאריך חשבונית" value={shown.invoiceDate} />
                  <Field label="עדכון אחרון" value={shown.lastUpdated} />
                  <Field label="הלקוח הגיע" value={shown.customerArrived} />
                  <Field label="סוכן" value={shown.agent} />
                  <Field label="ברוטו" value={shown.gross} ltr />
                  <Field label="הנחות" value={shown.discounts} ltr />
                  <Field label='מע"מ' value={shown.vat} ltr />
                  <Field label="שולם" value={shown.paid} ltr />
                  <Field label="יתרה פתוחה" value={shown.balance} ltr />
                  <Field
                    label="סכום לתשלום"
                    value={formatInvoiceAmountIls(shown.amountToPay)}
                    ltr
                  />
                </div>

                {shown.items ? (
                  <div className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-2">
                    <p className="text-xs font-bold text-[#8A6A4F]">פרטי חשבון</p>
                    <p className="mt-0.5 break-words text-sm font-medium text-[#3F2A1D]">{shown.items}</p>
                  </div>
                ) : null}

                {shown.lineItems.length > 0 &&
                !(shown.lineItems.length === 1 && shown.lineItems[0]?.description === shown.items) ? (
                  <div className="overflow-hidden rounded-2xl border border-[#F1DDBF] bg-white">
                    <p className="border-b border-[#F1DDBF] bg-[#FDF1DC] px-3 py-2 text-xs font-extrabold text-[#7C2D12]">
                      פירוט פריטים
                    </p>
                    <ul className="divide-y divide-[#F1DDBF]">
                      {shown.lineItems.map((item, index) => (
                        <li key={`${item.description}-${index}`} className="px-3 py-2">
                          <p className="text-sm font-extrabold text-[#0F172A]">{item.description}</p>
                          <p className="mt-1 text-xs font-medium text-[#8A6A4F]">
                            {[item.quantity ? `כמות ${item.quantity}` : null, item.unitPrice, item.amount]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : shown.lineItems.length === 1 && !shown.items ? (
                  <div className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-2">
                    <p className="text-xs font-bold text-[#8A6A4F]">פרטי חשבון</p>
                    <p className="mt-0.5 break-words text-sm font-medium text-[#3F2A1D]">
                      {shown.lineItems[0]?.description}
                    </p>
                  </div>
                ) : null}

                {shown.notes ? (
                  <div className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-2">
                    <p className="text-xs font-bold text-[#8A6A4F]">הערות</p>
                    <p className="mt-0.5 break-words text-sm font-medium text-[#3F2A1D]">{shown.notes}</p>
                  </div>
                ) : null}

                {shown.extraFields.length ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {shown.extraFields.map(field => (
                      <Field key={`${field.label}-${field.value}`} label={field.label} value={field.value} />
                    ))}
                  </div>
                ) : null}

                {shown.documentUrl ? (
                  <a
                    href={shown.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center rounded-2xl border border-[#cbeae8] bg-[#e3f5f4] px-3 py-2 text-sm font-extrabold text-[#0b4f5e] transition hover:bg-[#cbeae8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4f5e]"
                  >
                    {shown.documentLabel || "צפייה במסמך החשבונית"}
                  </a>
                ) : null}

                {loading ? (
                  <p className="flex items-center gap-2 text-sm font-medium text-[#8A6A4F]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#B45309]" />
                    טוען פרטים נוספים…
                  </p>
                ) : null}
                {error ? (
                  <p className="rounded-2xl border border-[#F1DDBF] bg-white px-3 py-2 text-sm font-medium text-[#8A6A4F]">
                    {error}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
