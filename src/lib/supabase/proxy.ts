// Runs before every page and API request (src/proxy.ts):
//   1. refreshes the sign-in cookie so it doesn't expire mid-visit
//   2. refuses changes sent from another website
//   3. sends signed-out people away from /portal and /admin, and anyone
//      with two-step sign-in back to finish it

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const OPEN_PORTAL_PAGES = ["/portal/login", "/portal/forgot-password", "/portal/reset-password"];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

function fromAnotherSite(request: NextRequest): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return false;
  // Paystack and email apps send no Origin; browsers always do.
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}

function assurance(token: string | undefined): string {
  try {
    const part = token!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part)).aal === "aal2" ? "aal2" : "aal1";
  } catch {
    return "aal1";
  }
}

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (under(path, "/api") && fromAnotherSite(request)) {
    return NextResponse.json({ error: "cross_site_request" }, { status: 403 });
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const isPrivate = (under(path, "/portal") && !OPEN_PORTAL_PAGES.includes(path)) || under(path, "/admin");
  const privateApi = ["/api/portal", "/api/account", "/api/subscribe", "/api/emergency", "/api/monthly-checks"].some((p) => under(path, p));
  if (!isPrivate && !privateApi) return response;

  // Sign-in service unreachable: let the page load and explain, rather than
  // signing everyone out.
  if (!user && error && (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500)) return response;

  let needsCode = false;
  if (user?.factors?.some((f) => f.status === "verified")) {
    const { data } = await supabase.auth.getSession();
    needsCode = assurance(data.session?.access_token) !== "aal2";
  }
  if (user && !needsCode) return response;
  if (privateApi) return needsCode ? NextResponse.json({ error: "two_step_required" }, { status: 401 }) : response;

  const login = request.nextUrl.clone();
  login.pathname = "/portal/login";
  login.search = "";
  if (path !== "/portal") login.searchParams.set("next", path + request.nextUrl.search);
  if (needsCode) login.searchParams.set("step", "code");
  const redirect = NextResponse.redirect(login);
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}
