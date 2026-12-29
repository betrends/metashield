// Settings the admin changes under Admin → Settings (table app_settings,
// migration 029). Falls back to these defaults if nothing is saved yet.

import type { SupabaseClient } from "@supabase/supabase-js";

export type AppSettings = {
  requireStaffTwoStep: boolean;
  signUpsOpen: boolean;
  alertFailedPayments: boolean;
  alertNewCases: boolean;
  alertNewTickets: boolean;
  /** Shown at the top of every client dashboard. Empty = hidden. */
  portalNotice: string;
};

export const DEFAULT_SETTINGS: AppSettings = {
  requireStaffTwoStep: false,
  signUpsOpen: true,
  alertFailedPayments: true,
  alertNewCases: true,
  alertNewTickets: true,
  portalNotice: "",
};

export function cleanSettings(value: unknown, base: AppSettings = DEFAULT_SETTINGS): AppSettings {
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const out = { ...base };
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[]) {
    const v = input[key];
    if (key === "portalNotice") {
      if (typeof v === "string") out.portalNotice = v.trim().slice(0, 240);
    } else if (typeof v === "boolean") out[key] = v;
  }
  return out;
}

let cache: { at: number; value: AppSettings } | null = null;

export async function getSettings(admin: SupabaseClient): Promise<AppSettings> {
  if (cache && Date.now() - cache.at < 15_000) return cache.value;
  const { data } = await admin.from("app_settings").select("data").eq("id", 1).maybeSingle();
  const value = cleanSettings(data?.data);
  cache = { at: Date.now(), value };
  return value;
}

export async function saveSettings(admin: SupabaseClient, value: AppSettings, by: string): Promise<boolean> {
  const { error } = await admin
    .from("app_settings")
    .upsert({ id: 1, data: value, updated_at: new Date().toISOString(), updated_by: by });
  if (error) {
    console.error("[settings] save failed:", error.message);
    return false;
  }
  cache = { at: Date.now(), value };
  return true;
}
