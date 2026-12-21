// Monthly compliance check for every protected account.
//
// Each month, on the client's package date (the day of the month their
// package renews, or started, for Lifetime), every protected account is due
// a short self-check: 8 yes/no questions. The team then reviews it — any
// "no" answers, and that the account is still live — and marks it
// confirmed (Passed) or found a problem (Needs attention).
//   Due      — check is waiting (reminder email after 7 days)
//   Overdue  — 14+ days and still not done (shown to the client and admin)
//
// Separately, from the 1st of each month clients can book a monthly team
// check: a time for the team to go through their accounts with them.
//
// Dates are calendar days in Lagos time (UTC+1, no daylight saving), as
// "YYYY-MM-DD" strings. Used by the client portal, admin and the daily job.

const DAY = 24 * 60 * 60 * 1000;
const LAGOS_OFFSET = 60 * 60 * 1000;

export const OVERDUE_AFTER_DAYS = 14;
export const REMINDER_AFTER_DAYS = 7;

export type MonthlyQuestion = { id: string; text: string; tip: string };

// Phrased so "Yes" is the safe answer; any "No" goes to the team.
export const MONTHLY_QUESTIONS: MonthlyQuestion[] = [
  {
    id: "two_factor",
    text: "Two-factor authentication is still turned on.",
    tip: "Turn it back on in Accounts Centre → Password and security → Two-factor authentication. An authenticator app is safest.",
  },
  {
    id: "contacts_current",
    text: "The email and phone number on the account are still yours, up to date, and only you can open them.",
    tip: "Update them in Accounts Centre → Personal details, and secure that email with its own strong password.",
  },
  {
    id: "no_warnings",
    text: "No new warnings, restrictions or violations in Account Status this month.",
    tip: "Don't appeal on your own yet. Take a screenshot of Account Status and send it to us on WhatsApp.",
  },
  {
    id: "no_strange_logins",
    text: "No login alerts, password-reset emails or codes that you didn't ask for.",
    tip: "Change your password now, log out devices you don't know (Accounts Centre → Where you're logged in), and message us.",
  },
  {
    id: "no_shared_access",
    text: "You haven't shared your login or connected any app you don't fully trust (follower, like or growth apps).",
    tip: "Remove apps you don't use in Settings → Apps and websites, then change your password.",
  },
  {
    id: "no_removed_posts",
    text: "Nothing you posted this month was removed or flagged.",
    tip: "Don't post it again. Send us a screenshot so we can check whether it puts the account at risk.",
  },
  {
    id: "no_name_change",
    text: "You haven't changed the account's username or name this month.",
    tip: "Fine if it was you, but frequent changes can trigger checks. Tell us what changed.",
  },
  {
    id: "ads_ok",
    text: "Your ads and payment method have no problems (or you don't run ads).",
    tip: "Open Meta Business Suite → Account quality and send us a screenshot.",
  },
];

export type MonthlyAnswers = Record<string, boolean>;

export function parseAnswers(input: unknown): MonthlyAnswers | null {
  if (!input || typeof input !== "object") return null;
  const out: MonthlyAnswers = {};
  for (const q of MONTHLY_QUESTIONS) {
    const v = (input as Record<string, unknown>)[q.id];
    if (typeof v !== "boolean") return null;
    out[q.id] = v;
  }
  return out;
}

export function flaggedQuestions(answers: MonthlyAnswers | null | undefined): MonthlyQuestion[] {
  if (!answers) return [];
  return MONTHLY_QUESTIONS.filter((q) => answers[q.id] === false);
}

// ── Dates ──────────────────────────────────────────────────────────────

export function lagosDate(ms: number = Date.now()): string {
  return new Date(ms + LAGOS_OFFSET).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date + "T00:00:00Z") + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / DAY);
}

function dateIn(year: number, month0: number, day: number): string {
  // Day 29–31 in a shorter month → that month's last day.
  const last = new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month0, Math.min(day, last))).toISOString().slice(0, 10);
}

// The day of the month the client's checks fall on: their package date.
export function anchorDay(sub: { renewsOn: string | null; createdAt: string | null }): number {
  if (sub.renewsOn) return Number(String(sub.renewsOn).slice(8, 10)) || 1;
  if (sub.createdAt) return Number(lagosDate(Date.parse(sub.createdAt)).slice(8, 10)) || 1;
  return 1;
}

// The latest check date on or before today.
export function currentDueOn(anchor: number, today: string): string {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1;
  const thisMonth = dateIn(y, m, anchor);
  return thisMonth <= today ? thisMonth : dateIn(m === 0 ? y - 1 : y, (m + 11) % 12, anchor);
}

// The first check date after today.
export function nextDueOn(anchor: number, today: string): string {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1;
  const thisMonth = dateIn(y, m, anchor);
  return thisMonth > today ? thisMonth : dateIn(m === 11 ? y + 1 : y, (m + 1) % 12, anchor);
}

// ── State of one account's check ──────────────────────────────────────

export type MonthlyCheckRow = {
  id: string;
  due_on: string;
  answers: MonthlyAnswers | null;
  submitted_at: string | null;
  team_status: "waiting" | "confirmed" | "issue";
  team_note: string | null;
  notified_at: string | null;
  reminded_at: string | null;
};

export type MonthlyState =
  | { key: "upcoming"; nextDueOn: string }
  | { key: "due"; dueOn: string; daysLate: number }
  | { key: "overdue"; dueOn: string; daysLate: number }
  | { key: "reviewing"; dueOn: string; flagged: number }
  | { key: "passed"; dueOn: string; nextDueOn: string }
  | { key: "issue"; dueOn: string; teamNote: string | null };

export function monthlyState(opts: {
  anchor: number;
  today: string;
  protectedSince: string; // Lagos date the account became protected
  startedOn: string; // Lagos date monthly checks were switched on
  row: MonthlyCheckRow | null; // the row for currentDueOn, if any
}): MonthlyState {
  const dueOn = currentDueOn(opts.anchor, opts.today);
  const next = nextDueOn(opts.anchor, opts.today);
  // Not protected for a full day before this date, or before checks
  // started: the first check is the next one.
  if (dueOn < opts.startedOn || dueOn <= opts.protectedSince) return { key: "upcoming", nextDueOn: next };
  const row = opts.row && opts.row.due_on === dueOn ? opts.row : null;
  if (row?.submitted_at) {
    if (row.team_status === "confirmed") return { key: "passed", dueOn, nextDueOn: next };
    if (row.team_status === "issue") return { key: "issue", dueOn, teamNote: row.team_note };
    return { key: "reviewing", dueOn, flagged: flaggedQuestions(row.answers).length };
  }
  const daysLate = daysBetween(dueOn, opts.today);
  return daysLate >= OVERDUE_AFTER_DAYS ? { key: "overdue", dueOn, daysLate } : { key: "due", dueOn, daysLate };
}

export function needsClientAction(state: MonthlyState): state is Extract<MonthlyState, { key: "due" | "overdue" }> {
  return state.key === "due" || state.key === "overdue";
}

export function prettyDate(date: string): string {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

// What the client sees for each state.
export function monthlyStateLabel(state: MonthlyState, many = false): { label: string; cls: string; hint: string } {
  const acct = many ? "accounts" : "account";
  switch (state.key) {
    case "due":
      return {
        label: "Check due",
        cls: "bg-risk-medium-bg text-risk-medium ring-risk-medium/30",
        hint: `Due ${prettyDate(state.dueOn)}. Takes about a minute.`,
      };
    case "overdue":
      return {
        label: "Overdue",
        cls: "bg-risk-high-bg text-risk-high ring-risk-high/30",
        hint: `Was due ${prettyDate(state.dueOn)} (${state.daysLate} days ago). Please do it now so we can keep your ${acct} protected.`,
      };
    case "reviewing":
      return {
        label: "Team reviewing",
        cls: "bg-brand-50 text-brand-700 ring-brand-200",
        hint:
          state.flagged > 0
            ? `Thanks. You answered "No" to ${state.flagged} ${state.flagged === 1 ? "question" : "questions"}; our team will contact you on WhatsApp.`
            : `Thanks. Our team is confirming your ${acct} ${many ? "are" : "is"} still live.`,
      };
    case "passed":
      return {
        label: "Passed",
        cls: "bg-risk-low-bg text-risk-low ring-risk-low/30",
        hint: `This month's check is done. Next check ${prettyDate(state.nextDueOn)}.`,
      };
    case "issue":
      return {
        label: "Needs attention",
        cls: "bg-risk-high-bg text-risk-high ring-risk-high/30",
        hint: state.teamNote ? `Our team: ${state.teamNote}` : "Our team found something to fix and will contact you on WhatsApp.",
      };
    case "upcoming":
      return {
        label: "Next check",
        cls: "bg-ink-50 text-ink-600 ring-ink-200",
        hint: `Your next monthly check is ${prettyDate(state.nextDueOn)}.`,
      };
  }
}

// One status for all of a client's accounts: the most urgent one wins.
const STATE_ORDER: MonthlyState["key"][] = ["overdue", "due", "issue", "reviewing", "passed", "upcoming"];
export function overallMonthlyState(states: MonthlyState[]): MonthlyState | null {
  for (const key of STATE_ORDER) {
    const s = states.find((x) => x.key === key);
    if (s) return s;
  }
  return null;
}

// Which month's check a state belongs to (used to hide the dashboard card
// until the next one comes due).
export function monthlyPeriod(state: MonthlyState): string {
  return state.key === "upcoming" ? state.nextDueOn : state.dueOn;
}

// ── Monthly team check booking ────────────────────────────────────────

export const BOOKING_TIMES = ["10:00", "12:00", "14:00", "16:00"] as const;

export function bookingMonth(today: string): string {
  return today.slice(0, 7);
}

// Public holidays the team doesn't book (month-day).
const CLOSED_DAYS = ["12-25", "12-26", "01-01"];

// Days a client can pick: the next 8 days from tomorrow, not Sundays or
// Christmas, Boxing Day and New Year's Day.
export function bookingDays(today: string): string[] {
  const days: string[] = [];
  for (let i = 1; days.length < 8 && i < 21; i++) {
    const d = addDays(today, i);
    if (new Date(d + "T00:00:00Z").getUTCDay() !== 0 && !CLOSED_DAYS.includes(d.slice(5))) days.push(d);
  }
  return days;
}

export function slotIso(date: string, time: string): string {
  return `${date}T${time}:00+01:00`;
}

export function isBookableSlot(slotAt: string, today: string): boolean {
  const ms = Date.parse(slotAt);
  if (!Number.isFinite(ms)) return false;
  const local = new Date(ms + LAGOS_OFFSET).toISOString();
  const date = local.slice(0, 10);
  const time = local.slice(11, 16);
  return bookingDays(today).includes(date) && (BOOKING_TIMES as readonly string[]).includes(time);
}

export function prettySlot(slotAt: string): string {
  const local = new Date(Date.parse(slotAt) + LAGOS_OFFSET).toISOString();
  const hour = Number(local.slice(11, 13));
  const time = `${hour % 12 || 12}${local.slice(13, 16) === ":00" ? "" : local.slice(13, 16)}${hour < 12 ? "am" : "pm"}`;
  return `${prettyDate(local.slice(0, 10))}, ${time}`;
}

export type TeamCheckBooking = {
  id: string;
  month: string;
  slotAt: string;
  status: "booked" | "done" | "missed" | "cancelled";
  clientNote: string | null;
  teamNote: string | null;
};
