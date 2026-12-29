// Password rules, shared by the forms and the server.

export const PASSWORD_MIN = 10;

const COMMON = ["password", "qwerty", "123456", "111111", "iloveyou", "letmein", "welcome", "abc123", "admin", "instagram", "facebook", "metashield"];

/** What's wrong with a new password, or null if it's fine. */
export function passwordProblem(password: string, email = ""): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > 72) return "Use 72 characters or fewer.";
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return "Mix letters and at least one number.";
  const lower = password.toLowerCase();
  const name = email.split("@")[0].toLowerCase();
  if (name.length > 3 && lower.includes(name)) return "Don't use your email in your password.";
  if (COMMON.some((c) => lower.includes(c) && password.length - c.length < 6)) return "That's too easy to guess. Try three random words and a number.";
  return null;
}

/** 0 (empty) to 4 (strong), for the strength meter. */
export function passwordStrength(password: string, email = ""): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  if (passwordProblem(password, email)) return 1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((r) => r.test(password)).length;
  if (password.length >= 14 && kinds >= 3) return 4;
  return password.length >= 12 || kinds >= 3 ? 3 : 2;
}
