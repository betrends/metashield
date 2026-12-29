# MetaShield design plan

One look for the website, the client dashboard and the admin dashboard.

**The idea:** clear sky, one solid shield. Calm light blue everywhere, and a
single orange that means "act now".

## Where things live

| What | File |
| --- | --- |
| Every colour, light and dark | `src/styles/tokens.css` |
| Type roles, buttons, fields, dashboard frame | `src/styles/components.css` |
| Scroll and 3D scenes | `src/styles/scenes.css` |
| Dark-mode fixes for Tailwind classes | `src/styles/dark-utilities.css` |
| Fonts | `src/fonts/` |
| Website building blocks | `src/components/site/ui.tsx` |
| Icons, platform logos | `src/components/site/Icon.tsx`, `PlatformMark.tsx` |
| Dashboard frame, bell, switches | `src/components/dash/` |
| Log in and sign up frame | `src/components/portal/AuthCard.tsx` |
| Package names, features and prices | `src/lib/portal/billing.ts` |
| Recovery fees | `src/lib/portal/case-fees.ts` |
| WhatsApp numbers, email, navigation | `src/lib/site-config.ts` |

To change a colour, change it once in `tokens.css`.

## Colour

| Token | Light mode | Use |
| --- | --- | --- |
| `brand-50` to `200` | `#f2f9ff` to `#c3e4fd` | Tinted sections, chips |
| `brand-400` | `#62b8f7` | **Signature light blue.** Primary buttons, logo |
| `brand-600` / `700` | `#0f74c4` / `#0c5c9e` | Icons, links, blue text |
| `signal-400` | `#ff9557` | **Complement.** Emergencies, counts, failed payments |
| `ink-900` / `600` / `500` | `#0c1c2f` / `#3a5069` / `#4c647d` | Headings, body, secondary text |
| `surface` / `canvas` | `#ffffff` / `#f5f9fd` | Cards, page background |
| `risk-low`, `medium`, `high` | green, amber, red | Status only, always with a word or icon |
| `chart-1` / `chart-2` | `#0f74c4` / `#e56a24` | Charts only |

- Orange means "act now". Using it for decoration removes that meaning.
- Text on light blue or orange is `text-on-brand`, never white or `ink-900`.
- No raw hex and no stock Tailwind colours (`green-600`, `purple-50`) in pages.

### Dark mode

`<html data-theme="dark">` swaps the tokens, so most things follow on their own.

| Class | Use |
| --- | --- |
| `deep` | A navy panel in both modes |
| `deep-ink` | Add to `deep` when it holds normal content, such as a card |
| `ms-dark` | A dark panel with its own white text |
| `ms-light` | A panel that stays light |

Check every new screen in both modes.

## Type

**Space Grotesk** carries headings, prices and numbers. **DM Sans** carries
everything people read or press.

| Class | Use |
| --- | --- |
| `t-hero` | Home page headline only, five words or fewer. 68px at most |
| `t-page` / `t-section` / `t-card` | Page, section and item titles |
| `t-lead` | Intro paragraphs |
| `t-num` | Prices, scores, counts |
| `dash-title` | Page title in a dashboard |

Sentence case. No all-caps labels above headings. No emoji as icons.
Nothing smaller than 12px, and 14px or more for anything worth reading.

## Building blocks

- **Emergency button:** orange, one per view. In the header on computers, floating on phones, and in the footer.
- **Packages:** `plans` in `billing.ts` are on sale. `retiredPlans` stay for clients who already have one.
- **Buttons:** `btn` plus `btn-primary`, `btn-signal`, `btn-quiet`,
  `btn-danger` or `btn-ghost-light`; add `btn-sm` in lists. One primary per section.
- **Forms:** `field` for every input, label above, error in a `Notice`.
- **Website pages:** start with `PageHero`, stack `Band`s, end with `EmergencyBand`.
- **Dashboard pages:** `dash-title`, one line of help, then `dash-card`s.
- Say what happened and what to do next in every error and empty state.

## Dashboards

- `DashShell` draws the sidebar, top bar and phone tabs. Add a page by adding
  it to the list in `PortalShell.tsx` or `AdminShell.tsx`.
- Admin menu items say who sees them (`for`). That only hides the link: the
  API route must also call `requireStaff(...)`, which is the real lock.
- Something a client must fix goes in `paymentProblems()` (stays until fixed) or
  `notifyClient()` (shows once in the bell).
- Charts: one axis, `chart-1` and `chart-2`, a legend, and a table of the same numbers.

## Motion and 3D

| Class / component | Effect |
| --- | --- |
| `rise` | Entrance on load, first screen only |
| `reveal`, `reveal-tilt` | Rises, or tilts up, as it scrolls in |
| `Shield3D` | WebGL shield: home hero and log-in only |

Scroll motion is CSS only, website only. Keep reduced motion working. Use
`overflow-clip`, not `overflow-hidden`, around moving or sticky content.

## The protection badge

Drawn in `src/lib/server/badge.tsx`: 3D shield, username, "Protected by MetaShield".
Two looks (Sky, Midnight) and two sizes (post, story). The shield is a picture of
the homepage one, in `assets/badge/shield.png`. Say "Protected", never "Verified":
verified means something else on Instagram and Facebook.

## Speed

- Website pages are prerendered. Don't read cookies or headers in the root or
  marketing layout: it makes every page render on request.
- Add `"use client"` only where there is real interaction.
- Links to `/portal` use `prefetch={false}`. `Action` does this for you.

## Copy

- Say what we do and what we can't. Never promise immunity or a recovery.
- Only show numbers, reviews and cases that can be backed up. Label samples.
