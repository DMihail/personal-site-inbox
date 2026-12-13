import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const rules = readFileSync(resolve(process.cwd(), "firestore.rules"), "utf8");

describe("firestore rules", () => {
  it("limits message access to operator documents", () => {
    expect(rules).toContain("function isOperator()");
    expect(rules).toContain("operators/$(request.auth.uid)");
    expect(rules).toContain("allow read, delete: if isOperator()");
    expect(rules).not.toMatch(/allow read, delete: if request\.auth != null;/);
  });

  it("does not allow clients to create messages or operator docs", () => {
    expect(rules).toContain("allow create: if false");
    expect(rules).toMatch(/match \/operators\/\{uid\}[\s\S]*allow write: if false/);
  });
});
