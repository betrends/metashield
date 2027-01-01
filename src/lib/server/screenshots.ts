// Screenshots sent with a recovery request. They can show private account
// details, so they sit in the private "documents" bucket and staff open them
// through short-lived links. Older requests hold a full public link instead.

import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "documents";
const FOLDER = "recovery-requests";
const PATH = /^recovery-requests\/\d{13}-[0-9a-f-]{36}\.(png|jpg|webp|gif|heic)$/;
const LINK_SECONDS = 60 * 60;

export const isScreenshotPath = (value: unknown): value is string => typeof value === "string" && PATH.test(value);

export async function saveScreenshot(admin: SupabaseClient, bytes: Buffer, ext: string, contentType: string): Promise<string | null> {
  const path = `${FOLDER}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const { error } = await admin.storage.from(BUCKET).upload(path, bytes, { contentType, upsert: false });
  if (error) {
    console.error("Screenshot upload failed:", error);
    return null;
  }
  return path;
}

/** True only when the value is one of our paths and the file is really there. */
export async function screenshotExists(admin: SupabaseClient, value: unknown): Promise<boolean> {
  if (!isScreenshotPath(value)) return false;
  const { data, error } = await admin.storage.from(BUCKET).createSignedUrl(value, 60);
  return !error && !!data?.signedUrl;
}

/** Stored values → links staff can open, in the same order. */
export async function screenshotLinks(admin: SupabaseClient, values: unknown[]): Promise<(string | null)[]> {
  const paths = [...new Set(values.filter(isScreenshotPath))];
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data, error } = await admin.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS);
    if (error) console.error("Couldn't sign screenshot links:", error);
    for (const d of data ?? []) if (d.path && d.signedUrl) signed.set(d.path, d.signedUrl);
  }
  return values.map((v) => (isScreenshotPath(v) ? (signed.get(v) ?? null) : typeof v === "string" && v.startsWith("https://") ? v : null));
}
