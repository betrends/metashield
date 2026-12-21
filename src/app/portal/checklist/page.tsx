import { ProtectionChecklist } from "@/components/portal/ProtectionChecklist";

export default function PortalChecklistPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-900">Protection checklist</h1>
      <p className="mt-1 text-sm text-ink-600">
        Do these on every account you want protected, then mark each one as done. Every step raises your account health.
      </p>
      <ProtectionChecklist />
    </div>
  );
}
