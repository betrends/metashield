"use client";

import { BackLink } from "@/components/BackLink";
import { RecoveryRequestForm } from "@/components/RecoveryRequestForm";
import { Icon } from "@/components/site/Icon";

export default function PortalNewCasePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BackLink fallback="/portal/cases" className="hidden items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900 lg:inline-flex">
        <Icon name="back" className="h-4 w-4" />
        Back
      </BackLink>
      <h1 className="dash-title lg:mt-4">Start a recovery</h1>
      <p className="mt-1 mb-6 text-ink-500">We save your case here, then open WhatsApp so you can talk to the person handling it.</p>
      <RecoveryRequestForm framed={false} />
    </div>
  );
}
