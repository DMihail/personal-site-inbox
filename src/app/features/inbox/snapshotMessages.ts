import type { Message } from "./types";
import { mapFirestoreMessage } from "./mapFirestoreMessage";

export type SnapshotMessageDoc = {
  id: string;
  data: () => unknown;
};

function sameTags(a: string[] | undefined, b: string[] | undefined): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((tag, index) => tag === b[index]);
}

export function messagesEqual(a: Message, b: Message): boolean {
  return (
    a.id === b.id &&
    a.senderName === b.senderName &&
    a.senderEmail === b.senderEmail &&
    a.company === b.company &&
    a.subject === b.subject &&
    a.preview === b.preview &&
    a.timestamp.getTime() === b.timestamp.getTime() &&
    a.isRead === b.isRead &&
    a.isImportant === b.isImportant &&
    a.isArchived === b.isArchived &&
    a.source === b.source &&
    (a.repliedAt?.getTime() ?? 0) === (b.repliedAt?.getTime() ?? 0) &&
    a.lastReplyPreview === b.lastReplyPreview &&
    sameTags(a.tags, b.tags)
  );
}

/** Maps a query snapshot, reusing the previous message object when the row did not change. */
export function mapSnapshotMessages(
  docs: Iterable<SnapshotMessageDoc>,
  previous: Message[],
  pendingIds: ReadonlySet<string>,
): Message[] {
  const previousById = new Map(previous.map((message) => [message.id, message]));
  const next: Message[] = [];

  for (const doc of docs) {
    if (pendingIds.has(doc.id)) continue;
    const mapped = mapFirestoreMessage(doc.id, doc.data());
    if (!mapped) continue;
    const prior = previousById.get(doc.id);
    next.push(prior && messagesEqual(prior, mapped) ? prior : mapped);
  }

  return next;
}

export function sameMessageList(previous: Message[], next: Message[]): boolean {
  return (
    previous.length === next.length && previous.every((message, index) => message === next[index])
  );
}

function errorCode(error: unknown): string {
  if (!error || typeof error !== "object" || !("code" in error)) return "";
  return typeof error.code === "string" ? error.code : "";
}

/** Turns a Firestore listener failure into a message the operator can act on. */
export function inboxLoadErrorMessage(error: unknown): string {
  const code = errorCode(error);
  const text = error instanceof Error ? error.message : "";
  if (code === "permission-denied" || /permission-denied|insufficient permissions/i.test(text)) {
    return "This signed-in account is not an inbox operator. Create operators/{uid} in Firestore, then try again.";
  }
  if (text) return text;
  return "Could not connect to inbox";
}
