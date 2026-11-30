import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidPostId } from "./post-id";

describe("isValidPostId", () => {
  it("accepts a UUID", () => {
    assert.equal(isValidPostId("550e8400-e29b-41d4-a716-446655440000"), true);
  });

  it("rejects malformed IDs before they reach the database", () => {
    assert.equal(isValidPostId("new."), false);
    assert.equal(isValidPostId("not-a-uuid"), false);
  });
});
