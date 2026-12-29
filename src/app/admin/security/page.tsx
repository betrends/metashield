"use client";

import { useStaffRole } from "@/components/admin/AdminShell";
import { SecuritySettings } from "@/components/dash/SecuritySettings";
import { Notice } from "@/components/portal/AuthCard";

// For agents and support users. The admin has the same under Settings.
export default function StaffSecurityPage() {
  const role = useStaffRole();
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="dash-title">My sign-in</h1>
      {role?.mfa.setupRequired ? <Notice tone="bad">The admin requires two-step sign-in. Turn it on below to open the dashboard.</Notice> : null}
      {/* A full reload picks up the new access. */}
      <SecuritySettings staff onTwoStepChange={() => window.location.reload()} />
    </div>
  );
}
