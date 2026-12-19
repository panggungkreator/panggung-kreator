import "server-only";

export function getMembershipGroupInvite(): string | null {
  const value = process.env.WHATSAPP_MEMBERSHIP_INVITE_URL?.trim();
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.origin === "https://chat.whatsapp.com" && /^\/[A-Za-z0-9]+\/?$/.test(url.pathname)
      ? `${url.origin}${url.pathname}`
      : null;
  } catch {
    return null;
  }
}
