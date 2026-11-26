import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getSlugConflictState } from "./post-action-errors";

describe("getSlugConflictState", () => {
  it("finds the posts_slug_unique violation in a Drizzle-wrapped cause", () => {
    assert.deepEqual(
      getSlugConflictState(
        new Error("Failed query: ...", {
          cause: Object.assign(new Error("duplicate key"), {
            code: "23505",
            constraint_name: "posts_slug_unique",
          }),
        }),
      ),
      {
        fieldErrors: { slug: ["That slug is already in use."] },
        message: "Please choose a different slug.",
      },
    );
  });

  it("does not handle other errors or constraints", () => {
    assert.equal(
      getSlugConflictState(
        new Error("Failed query", {
          cause: Object.assign(new Error("duplicate key"), {
            code: "23505",
            constraint_name: "users_email_unique",
          }),
        }),
      ),
      null,
    );
    assert.equal(
      getSlugConflictState(
        new Error("Failed query", {
          cause: Object.assign(new Error("foreign key violation"), {
            code: "23503",
            constraint_name: "posts_slug_unique",
          }),
        }),
      ),
      null,
    );
    assert.equal(
      getSlugConflictState(new Error("duplicate posts_slug_unique")),
      null,
    );
  });

  it("stops walking the cause chain at the depth limit", () => {
    let error: Error = new Error("duplicate key");
    Object.assign(error, {
      code: "23505",
      constraint_name: "posts_slug_unique",
    });

    for (let depth = 0; depth <= 10; depth += 1) {
      error = new Error("wrapped", { cause: error });
    }

    assert.equal(getSlugConflictState(error), null);
  });
});
