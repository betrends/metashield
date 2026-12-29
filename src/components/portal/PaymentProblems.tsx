import Link from "next/link";
import { Icon } from "@/components/site/Icon";

export type Problem = { id: string; kind: string; title: string; body: string; action: string; href: string };

/** Stays at the top of every page until the payment is sorted out. */
export function PaymentProblems({ problems }: { problems: Problem[] }) {
  if (!problems.length) return null;
  return (
    <div className="mb-6 space-y-3" role="alert">
      {problems.slice(0, 3).map((p) => {
        const soft = p.kind === "checkout_unfinished";
        return (
          <div
            key={p.id}
            className={`flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:px-5 ${
              soft ? "border-signal-300 bg-signal-100" : "border-risk-high/35 bg-risk-high-bg"
            }`}
          >
            <span className="flex flex-1 items-start gap-3">
              <Icon name="alert" className={`mt-0.5 h-5.5 w-5.5 ${soft ? "text-signal-600" : "text-risk-high"}`} />
              <span>
                <span className="block font-semibold text-ink-900">{p.title}</span>
                <span className="block text-[0.95rem] text-ink-700">{p.body}</span>
              </span>
            </span>
            <Link href={p.href} className="btn btn-signal btn-sm shrink-0">
              {p.action}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
