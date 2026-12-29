// The main selling point as a band for marketing pages: with any package,
// account recovery comes at no extra cost, shown side by side.

import { Action } from "@/components/site/ui";
import { Icon } from "@/components/site/Icon";

export function NoExtraCostBanner({
  packagesHref = "/pricing#packages",
  secondary = { href: "/check-my-account", label: "Check my account" },
}: {
  packagesHref?: string;
  secondary?: { href: string; label: string } | null;
}) {
  return (
    <section className="container-page py-6 sm:py-10">
      <div className="deep ms-dark reveal grid items-center gap-10 rounded-[2rem] px-5 py-10 sm:px-12 sm:py-16 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <h2 className="t-section">Recovery at no extra cost</h2>
          <p className="t-lead mt-5 max-w-lg">
            Subscribe once. If your Instagram or Facebook is ever hacked or suspended, our team handles the recovery with no recovery fee on top.
            From <strong className="font-semibold text-white">₦10,000/month</strong> (≈ $7).
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Action href={packagesHref} arrow>
              See the packages
            </Action>
            {secondary ? (
              <Action href={secondary.href} tone="ghost-light">
                {secondary.label}
              </Action>
            ) : null}
          </div>
        </div>
        <div>
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-2xl border border-white/12 px-5 py-5 sm:px-6">
              <p>Without a package</p>
              <p className="font-semibold text-white">You pay a recovery fee</p>
            </div>
            <div className="rounded-2xl bg-brand-400 px-5 py-6 text-on-brand sm:px-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <p className="font-medium">With a package</p>
                <p className="t-num text-4xl font-medium">
                  ₦0 <span className="text-base tracking-normal">recovery fee</span>
                </p>
              </div>
              <ul className="mt-5 grid gap-2.5 border-t border-[#0c1c2f]/20 pt-5 sm:grid-cols-2">
                {["No fee or deposit", "Your own recovery agent", "Regular security checks", "Meta ads on Elite and Business"].map((x) => (
                  <li key={x} className="flex items-center gap-2 text-[0.95rem] font-medium">
                    <Icon name="check" className="h-4 w-4" />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed">
            For accounts that are hacked or still suspended, not ones already disabled. Recovery isn&apos;t guaranteed; Meta makes the final decision.
          </p>
        </div>
      </div>
    </section>
  );
}
