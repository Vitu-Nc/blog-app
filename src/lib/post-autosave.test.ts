import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createAutosaveInsertValues,
  createAutosaveUpdateValues,
  createDraftAutosaveFormData,
  createSingleFlight,
  getAutosavePostGuardState,
  shouldSkipAutosaveForTitle,
} from "./post-autosave";
import { validatePostForm } from "./post-validation";

const fields = {
  title: "A draft",
  slug: "a-draft",
  excerpt: "An excerpt",
  content: "",
};

describe("post autosave rules", () => {
  it("skips autosave while the title is empty or whitespace", () => {
    assert.equal(shouldSkipAutosaveForTitle(""), true);
    assert.equal(shouldSkipAutosaveForTitle(" \n "), true);
    assert.equal(shouldSkipAutosaveForTitle("A title"), false);
  });

  it("creates drafts with the database author and null publication timestamps", () => {
    const now = new Date("2026-12-03T19:00:00.000Z");
    const insertValues = createAutosaveInsertValues(fields, "db-user-id", now);

    assert.equal(insertValues.authorId, "db-user-id");
    assert.equal(insertValues.publishedAt, null);
    assert.equal(insertValues.firstPublishedAt, null);
    assert.equal(insertValues.updatedAt, now);
  });

  it("updates draft fields without including publication timestamps or author", () => {
    const updateValues = createAutosaveUpdateValues(
      fields,
      new Date("2026-12-03T19:00:00.000Z"),
    );

    assert.equal("publishedAt" in updateValues, false);
    assert.equal("firstPublishedAt" in updateValues, false);
    assert.equal("authorId" in updateValues, false);
  });

  it("uses the same denial response for missing and non-owned posts", () => {
    const missingPost = getAutosavePostGuardState(null, false);
    const nonOwnedPost = getAutosavePostGuardState(
      { id: "post-id", publishedAt: null },
      false,
    );

    assert.deepEqual(nonOwnedPost, missingPost);
  });

  it("refuses published and scheduled posts", () => {
    const publishedState = getAutosavePostGuardState(
      { id: "published", publishedAt: new Date("2026-12-02T00:00:00Z") },
      true,
    );
    const scheduledState = getAutosavePostGuardState(
      { id: "scheduled", publishedAt: new Date("2026-12-04T00:00:00Z") },
      true,
    );

    assert.equal(
      publishedState?.message,
      "Autosave is only available for draft posts.",
    );
    assert.equal(
      scheduledState?.message,
      "Autosave is only available for draft posts.",
    );
  });

  it("forces autosave validation input to draft and allows empty content", () => {
    const submitted = new FormData();
    submitted.set("title", fields.title);
    submitted.set("slug", fields.slug);
    submitted.set("excerpt", fields.excerpt);
    submitted.set("content", "");
    submitted.set("intent", "publish");
    submitted.set("publishedAt", "2026-12-04T00:00:00.000Z");

    const autosaveFormData = createDraftAutosaveFormData(submitted);
    const parsed = validatePostForm(autosaveFormData);

    assert.equal(autosaveFormData.get("intent"), "draft");
    assert.equal(autosaveFormData.get("publishedAt"), "");
    assert.equal(parsed.success, true);
  });

  it("coalesces concurrent initial autosaves into one operation", async () => {
    const singleFlight = createSingleFlight<string>();
    let resolveOperation: (value: string) => void = () => {};
    let operationCount = 0;
    const operation = () =>
      new Promise<string>((resolve) => {
        operationCount += 1;
        resolveOperation = resolve;
      });

    const first = singleFlight.run(operation);
    const second = singleFlight.run(operation);
    assert.equal(first, second);
    assert.equal(singleFlight.isRunning(), true);

    await Promise.resolve();
    resolveOperation("draft-id");
    assert.equal(await first, "draft-id");
    assert.equal(await second, "draft-id");
    assert.equal(operationCount, 1);
    assert.equal(singleFlight.isRunning(), false);
  });
});
