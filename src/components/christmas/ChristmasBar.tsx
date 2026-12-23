"use client";

// Christmas on the public site: a festive bar above the header with a
// holiday safety tip, a string of twinkling lights, and the snowfall
// (which visitors can switch off). Only shows in the Christmas season.

import { useEffect, useState } from "react";
import { useChristmas } from "@/lib/season";
import { useT } from "@/lib/i18n/client";
import { ChristmasSnow } from "./ChristmasSnow";

const SNOW_KEY = "ms-xmas-snow";
const BAR_KEY = "ms-xmas-bar-hidden";

export function ChristmasBar() {
  const t = useT();
  const season = useChristmas();
  const [snow, setSnow] = useState(true);
  const [barHidden, setBarHidden] = useState(false);

  useEffect(() => {
    try {
      // Saved choices, only readable in the browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSnow(localStorage.getItem(SNOW_KEY) !== "off");
      setBarHidden(localStorage.getItem(BAR_KEY) === String(new Date().getFullYear()));
    } catch {}
  }, []);

  if (!season) return null;

  function toggleSnow() {
    const next = !snow;
    setSnow(next);
    try {
      localStorage.setItem(SNOW_KEY, next ? "on" : "off");
    } catch {}
  }
  function hideBar() {
    setBarHidden(true);
    try {
      localStorage.setItem(BAR_KEY, String(new Date().getFullYear()));
    } catch {}
  }

  return (
    <>
      {snow ? <ChristmasSnow /> : null}
      {barHidden ? null : (
        <div className="ms-dark relative overflow-hidden bg-[#0f1f4d] text-white">
          <div className="ms-xmas-lights" aria-hidden="true" />
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 pb-3 pt-4 text-sm sm:px-6 lg:px-8">
            <span className="text-lg leading-none" aria-hidden="true">
              🎄
            </span>
            <p className="min-w-0 flex-1 leading-snug text-white/90">
              <strong className="font-semibold text-white">{t("Merry Christmas from MetaShield!")}</strong>{" "}
              <span className="hidden text-white/75 sm:inline">
                {t("Scammers get busy over the holidays: Meta will never DM you about your account or ask for your password.")}
              </span>
              <span className="text-white/75 sm:hidden">{t("Meta will never DM you about your account.")}</span>
            </p>
            <button
              type="button"
              onClick={toggleSnow}
              aria-label={snow ? t("Stop the snow") : t("Let it snow")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 px-2 py-1 text-xs font-semibold text-white/85 transition-colors hover:bg-white/10 sm:px-3"
            >
              <span aria-hidden="true">{snow ? "❄️" : "☃️"}</span>
              <span className="hidden sm:inline">{snow ? t("Stop the snow") : t("Let it snow")}</span>
            </button>
            <button
              type="button"
              onClick={hideBar}
              aria-label={t("Close")}
              className="shrink-0 rounded-full p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// A small Santa hat that sits on the logo's corner in season.
export function SantaHat() {
  const season = useChristmas();
  if (!season) return null;
  return (
    <svg
      viewBox="0 0 48 34"
      aria-hidden="true"
      className="pointer-events-none absolute -left-[9px] -top-[17px] h-[26px] w-[37px] -rotate-[16deg] drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]"
    >
      <path d="M7 25 C9 12 18 4 28 4.5 C35 5 40 10 42 17 C38 14.5 33.5 13.5 30.5 14.5 C33 17.5 34.5 21 35 25 Z" fill="#d7263d" />
      <path d="M30.5 14.5 C33 17.5 34.5 21 35 25 L31 25 C30.5 21 29.5 18 27.5 15.5 Z" fill="#b51d31" />
      <rect x="3.5" y="22.5" width="35" height="9" rx="4.5" fill="#ffffff" />
      <rect x="3.5" y="27.5" width="35" height="4" rx="2" fill="#e8ecf6" />
      <circle cx="42.5" cy="18" r="4.6" fill="#ffffff" />
      <circle cx="43.5" cy="19.5" r="2.4" fill="#e8ecf6" />
    </svg>
  );
}
