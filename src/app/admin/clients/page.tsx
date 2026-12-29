"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrandLoader } from "@/components/BrandLoader";
import { Icon } from "@/components/site/Icon";

type Client = {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  joinedAt: string;
  accountCount: number;
  caseCount: number;
  unpaidCaseCount: number;
};

export default function AdminClientsPage() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[] | "loading" | "unauthorized">("loading");

  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/admin/clients");
      if (res.status === 403) {
        setClients("unauthorized");
        return;
      }
      const data = await res.json();
      setClients(data.clients ?? []);
    }
    load();
  }, []);

  if (clients === "unauthorized") {
    return <p className="text-sm text-ink-500">You don&apos;t have access to this page.</p>;
  }

  const q = search.trim().toLowerCase();
  const shown = clients === "loading" ? [] : clients.filter((c) => !q || [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q)));

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="dash-title">Clients</h1>
          <p className="mt-1 text-ink-600">Everyone who has signed up, newest first.</p>
        </div>
        <label className="relative sm:w-80">
          <span className="sr-only">Search clients</span>
          <Icon name="search" className="absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-ink-500" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or phone" className="field !pl-11" />
        </label>
      </div>

      {clients === "loading" ? (
        <BrandLoader label="Loading…" />
      ) : clients.length === 0 ? (
        <div className="mt-8 rounded-[1.25rem] border border-ink-100 bg-surface p-10 text-center ">
          <p className="text-sm text-ink-400">No one has signed up yet.</p>
        </div>
      ) : (
        <>
        {shown.length ? null : <p className="dash-card mt-6 py-10 text-center text-ink-600">No client matches that.</p>}
        <ul className="mt-6 space-y-3 lg:hidden">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clients/${c.id}`} className="dash-card flex items-center gap-3 !p-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink-900">{c.name || c.email}</span>
                  <span className="block truncate text-sm text-ink-600">{c.email}</span>
                  <span className="mt-1 block text-sm text-ink-500">
                    {c.accountCount} account{c.accountCount === 1 ? "" : "s"}, {c.caseCount} case{c.caseCount === 1 ? "" : "s"}
                    {c.unpaidCaseCount ? <span className="font-semibold text-risk-high">, {c.unpaidCaseCount} unpaid</span> : null}
                  </span>
                </span>
                <Icon name="arrow" className="h-4.5 w-4.5 text-brand-600" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 hidden overflow-hidden lg:block rounded-[1.25rem] border border-ink-100 bg-surface ">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-100 text-xs text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium">Accounts</th>
                  <th className="px-5 py-3 font-medium">Cases</th>
                  <th className="px-5 py-3 font-medium">Unpaid</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/admin/clients/${c.id}`)}
                    className="cursor-pointer border-b border-ink-50 last:border-b-0 hover:bg-ink-50"
                  >
                    <td className="px-5 py-3.5 font-medium text-ink-900">{c.name || "No name"}</td>
                    <td className="px-5 py-3.5 text-ink-600">
                      <a
                        href={`mailto:${c.email}`}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-brand-600"
                      >
                        {c.email}
                      </a>
                    </td>
                    <td className="px-5 py-3.5 text-ink-600">
                      {c.phone ? (
                        <a
                          href={`tel:${c.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-brand-600"
                        >
                          {c.phone}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-ink-600">{c.accountCount}</td>
                    <td className="px-5 py-3.5 text-ink-600">{c.caseCount}</td>
                    <td className="px-5 py-3.5">
                      {c.unpaidCaseCount > 0 ? (
                        <span className="rounded-full bg-risk-high-bg px-2.5 py-1 text-xs font-semibold text-risk-high">
                          {c.unpaidCaseCount}
                        </span>
                      ) : (
                        <span className="text-ink-400">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-ink-500">
                      {new Date(c.joinedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
