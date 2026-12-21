import { describe, expect, it } from "vitest";
import { createMessage, resetMessageIds } from "@tests/fixtures/messages";
import {
  inboxLoadErrorMessage,
  mapSnapshotMessages,
  sameMessageList,
} from "@/app/features/inbox/snapshotMessages";

describe("snapshotMessages", () => {
  it("reuses the previous message object when the snapshot row is unchanged", () => {
    resetMessageIds();
    const previous = createMessage({
      id: "m1",
      senderName: "Ada",
      senderEmail: "ada@example.com",
      subject: "Message from Ada",
      preview: "Hello",
      timestamp: new Date("2024-06-15T12:00:00Z"),
    });

    const next = mapSnapshotMessages(
      [
        {
          id: "m1",
          data: () => ({
            name: "Ada",
            email: "ada@example.com",
            company: "Acme",
            message: "Hello",
            createdAt: { toDate: () => new Date("2024-06-15T12:00:00Z") },
          }),
        },
      ],
      [previous],
      new Set(),
    );

    expect(next).toHaveLength(1);
    expect(next[0]).toBe(previous);
    expect(sameMessageList([previous], next)).toBe(true);
  });

  it("skips pending deletes and malformed docs", () => {
    const next = mapSnapshotMessages(
      [
        { id: "gone", data: () => ({ name: "Ada", email: "ada@example.com", message: "Hi" }) },
        { id: "bad", data: () => ({ email: "ada@example.com" }) },
      ],
      [],
      new Set(["gone"]),
    );
    expect(next).toEqual([]);
  });

  it("explains a permission-denied listener error", () => {
    const error = Object.assign(new Error("Missing or insufficient permissions."), {
      code: "permission-denied",
    });
    expect(inboxLoadErrorMessage(error)).toMatch(/operators\/\{uid\}/);
  });
});
