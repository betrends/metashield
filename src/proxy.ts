// Next.js 16 renamed middleware.ts → proxy.ts (see AGENTS.md). Runs on
// every matched request to keep the Supabase auth session cookie fresh.

import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const response = await updateSession(request);
  // The site is also reachable on *.vercel.app (Paystack's webhook uses it).
  // Tell search engines not to list that copy, so Google only shows
  // metashield.online instead of splitting the site across two addresses.
  const host = (request.headers.get("host") ?? "").toLowerCase();
  if (host.endsWith(".vercel.app")) response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

export const config = {
  matcher: [
    // Skip static assets and image optimization so those keep loading
    // fast without going through the session-refresh logic.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
