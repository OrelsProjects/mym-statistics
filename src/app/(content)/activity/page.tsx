"use client";

import { ActivitySpotBanners, useTodayActivitySpots } from "@/app/(content)/statistics/activitySpots";

export default function ActivityPage() {
  const { data, loading, error } = useTodayActivitySpots();

  return (
    <div className="flex flex-col gap-6 pb-8" dir="rtl">
      <div className="mx-auto w-full max-w-4xl 4k:max-w-screen-2xl">
        <h1 className="text-2xl font-extrabold text-[#0F172A] md:text-3xl">פעילות</h1>
        <p className="mt-1 text-sm font-medium text-[#64748B] md:text-base">
          כמה מקומות נשארו היום בצלילות היכרות, מודרכות ורענון, לפי שעה.
        </p>
      </div>
      <ActivitySpotBanners data={data} loading={loading} error={error} />
    </div>
  );
}
