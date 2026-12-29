// Slows down password guessing and form spam. Counts live in the database
// (function hit_rate_limit, migration 029) so every server shares them; if
// that isn't there, each server counts in memory.

import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

const memory = new Map<string, { hits: number; start: number }>();

function hitMemory(key: string, limit: number, windowSeconds: number): boolean {
  const now = Date.now();
  if (memory.size > 10_000) memory.clear();
  const row = memory.get(key);
  if (!row || now - row.start > windowSeconds * 1000) {
    memory.set(key, { hits: 1, start: now });
    return true;
  }
  row.hits += 1;
  return row.hits <= limit;
}

export function clientIp(request: Request): string {
  // Set by Vercel; the caller can't choose it there.
  return (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown").trim();
}

/** Counts one attempt per rule. False once any rule is over its limit. */
export async function withinLimit(...rules: { key: string; limit: number; windowSeconds: number }[]): Promise<boolean> {
  const results = await Promise.all(
    rules.map(async (rule) => {
      const key = createHash("sha256").update(rule.key).digest("hex");
      try {
        const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
          p_key: key,
          p_limit: rule.limit,
          p_window_seconds: rule.windowSeconds,
        });
        if (!error && typeof data === "boolean") return data;
      } catch {
        // Counted in memory below.
      }
      return hitMemory(key, rule.limit, rule.windowSeconds);
    }),
  );
  return results.every(Boolean);
}

export const tooMany = () => NextResponse.json({ error: "too_many_attempts" }, { status: 429 });
