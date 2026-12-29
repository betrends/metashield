"use client";

export function Toggle({ label, help, checked, onChange, disabled }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex items-start justify-between gap-5 py-4 ${disabled ? "" : "cursor-pointer"}`}>
      <span>
        <span className="block font-medium text-ink-900">{label}</span>
        {help ? <span className="mt-0.5 block text-[0.95rem] text-ink-600">{help}</span> : null}
      </span>
      <span className="relative mt-0.5 shrink-0">
        <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="block h-7 w-12 rounded-full bg-ink-300 transition-colors peer-checked:bg-brand-600 peer-disabled:opacity-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600" />
        <span className="absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
