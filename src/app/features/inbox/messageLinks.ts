/** Shared helpers for inbox mutation UX (toasts / deep links). */

export function mutationErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Deep-link path for opening a message from a push notification. */
export function messageDeepLinkPath(messageId: string): string {
  const id = messageId.trim();
  if (!id) return "/inbox";
  return `/inbox?message=${encodeURIComponent(id)}`;
}

export function parseMessageIdFromSearch(search: string): string | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const id = params.get("message")?.trim();
  return id || null;
}

/** Rejects header-injection and non-address characters before building a mailto link. */
const SAFE_EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function mailtoUrl(email: string): string | null {
  const trimmed = email.trim();
  if (!SAFE_EMAIL.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}
