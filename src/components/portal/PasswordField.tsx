"use client";

// Password box with show/hide. With `meter`, also shows how strong a new
// password is and what to change (rules in lib/password.ts).

import { useId, useState } from "react";
import { Icon } from "@/components/site/Icon";
import { PASSWORD_MIN, passwordProblem, passwordStrength } from "@/lib/password";

const WORDS = ["", "Too weak", "Okay", "Good", "Strong"];
const BARS = ["", "bg-risk-high", "bg-signal-400", "bg-brand-400", "bg-risk-low"];

export function PasswordField({
  label,
  value,
  onChange,
  meter = false,
  email,
  aside,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  meter?: boolean;
  email?: string;
  aside?: React.ReactNode;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const score = passwordStrength(value, email);
  const problem = value ? passwordProblem(value, email) : null;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-medium text-ink-900">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          required
          type={show ? "text" : "password"}
          autoComplete={meter ? "new-password" : "current-password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={meter ? `${id}-help` : undefined}
          className="field !pr-13"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-1 grid w-11 place-items-center text-ink-500 hover:text-ink-900"
        >
          <Icon name={show ? "eyeOff" : "eye"} />
        </button>
      </div>
      {meter ? (
        <>
          <div className="mt-2.5 flex gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors ${n <= score ? BARS[score] : "bg-ink-100"}`} />
            ))}
          </div>
          <p id={`${id}-help`} className="mt-2 text-sm text-ink-500">
            {problem ?? (value ? WORDS[score] : `At least ${PASSWORD_MIN} characters, with a number.`)}
          </p>
        </>
      ) : null}
    </div>
  );
}
