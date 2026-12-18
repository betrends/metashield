// Link to an account's public profile, when the saved handle is a real
// username. Display names (e.g. "Ada Obi Fashion") get no link.
export function profileUrl(platform: string, handle: string): string | null {
  const p = platform.trim().toLowerCase();
  const h = handle.trim().replace(/^@/, "");
  if (p.includes("instagram") && /^[A-Za-z0-9._]{1,30}$/.test(h)) return `https://www.instagram.com/${h}/`;
  if (p.includes("facebook") && /^[A-Za-z0-9.]{5,50}$/.test(h)) return `https://www.facebook.com/${h}`;
  return null;
}

// "@ada.styles" for usernames; display names stay as they are.
export function displayHandle(platform: string, handle: string): string {
  const h = handle.trim();
  return profileUrl(platform, h) && !h.startsWith("@") ? `@${h}` : h;
}
