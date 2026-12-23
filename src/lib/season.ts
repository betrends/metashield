"use client";

// Christmas season (10 Dec – 6 Jan, Lagos time). The festive touches on the
// public site switch themselves on and off by date. Add ?xmas=1 to any page
// to preview them out of season.

import { useEffect, useState } from "react";

export function isChristmasSeason(date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", month: "numeric", day: "numeric" }).formatToParts(date);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return (month === 12 && day >= 10) || (month === 1 && day <= 6);
}

// True only in the browser, in season (so server and first paint match).
export function useChristmas(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get("xmas") === "1";
    // Depends on the visitor's clock, so only knowable after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(preview || isChristmasSeason());
  }, []);
  return on;
}
