import Link from "next/link";

/** Shown on /messages when the signed-in user is not on the messages allowlist. */
export function MessagesNoAccess() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10" dir="rtl">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-[#E2E8F0]">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FEF2F2] text-3xl" aria-hidden>
          🚫
        </div>
        <h1 className="text-2xl font-black text-[#0F172A]" data-testid="messages-no-access">אין הרשאה</h1>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-[#475569]">
          עמוד ההודעות פתוח רק למיילים שאיציק אישר. החשבון הזה לא נמצא ברשימה.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-[#FFF7ED] px-5 py-3 text-base font-black text-[#C2410C] ring-1 ring-[#FED7AA]"
        >
          לעמוד הראשי
        </Link>
      </div>
    </div>
  );
}
