import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFirstPublishedAt } from "./post-publication";

describe("getFirstPublishedAt", () => {
  it("sets the initial publication timestamp when publishing a new post", () => {
    const publishedAt = new Date("2026-11-26T19:00:00.000Z");
    assert.equal(getFirstPublishedAt(null, null, publishedAt), publishedAt);
  });

  it("preserves the first timestamp when updating a previously published post", () => {
    const firstPublishedAt = new Date("2026-01-01T00:00:00.000Z");
    const laterPublishedAt = new Date("2026-11-26T19:00:00.000Z");
    assert.equal(
      getFirstPublishedAt(firstPublishedAt, laterPublishedAt, null),
      firstPublishedAt,
    );
  });

  it("keeps a scheduled timestamp when a scheduled post is moved to draft", () => {
    const scheduledAt = new Date("2026-12-01T00:00:00.000Z");
    assert.equal(getFirstPublishedAt(null, scheduledAt, null), scheduledAt);
  });
});
