// Who is signed in to the admin area and what they may do. Answers
// { role: null } for clients, so the portal can ask too.

import { NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin/auth";

export async function GET() {
  return NextResponse.json({ role: await getAdminRole() });
}
