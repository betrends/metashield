"use client";

import { useState } from "react";
import { Icon } from "@/components/site/Icon";
import { contact } from "@/lib/site-config";

// Also shown on the client dashboard's "Need help?" card.
export const supportChannels = [
  {
    label: "WhatsApp",
    description: contact.supportWhatsappDisplay,
    href: contact.supportWhatsapp,
    external: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 8.8c.3-.7 1-1.5 1.6-1.4.4 0 .8.9 1 1.4.2.4 0 .7-.2.9l-.5.5c.4 1 1.4 2 2.4 2.4l.5-.5c.2-.2.5-.4.9-.2.5.2 1.4.6 1.4 1 .1.6-.7 1.3-1.4 1.6-1 .4-2.4-.1-3.6-1.3s-1.7-2.6-1.3-3.6c0-.3.1-.5.2-.8Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    label: "Instagram",
    description: "Message us a DM",
    href: contact.instagram,
    external: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: "Email",
    description: contact.email,
    href: `mailto:${contact.email}`,
    external: false,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="m4 6.5 8 6 8-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

// Opens under the sidebar's "Contact Support" item, so reaching a
// human doesn't require a trip to the marketing contact page.
export function ContactSupportMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="dash-nav w-full text-left"
      >
        <Icon name="headset" />
        Contact support
        <Icon name="chevron" className={`!ml-auto h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div className="mt-1 mb-2">
          {supportChannels.map((channel) => (
            <a
              key={channel.label}
              href={channel.href}
              target={channel.external ? "_blank" : undefined}
              rel={channel.external ? "noopener noreferrer" : undefined}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-700 hover:bg-brand-50 hover:text-brand-700"
              onClick={() => setOpen(false)}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                {channel.icon}
              </span>
              <span>
                <span className="block font-semibold">{channel.label}</span>
                <span className="block text-xs text-ink-400">{channel.description}</span>
              </span>
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
