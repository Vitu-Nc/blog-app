import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getSlugConflictState } from "./post-action-errors";

describe("getSlugConflictState", () => {
  it("returns a field-level slug error for the posts_slug_unique violation", () => {
    assert.deepEqual(
      getSlugConflictState({
        code: "23505",
        constraint_name: "posts_slug_unique",
        message: "duplicate key value violates unique constraint",
      }),
      {
        fieldErrors: { slug: ["That slug is already in use."] },
        message: "Please choose a different slug.",
      },
    );
  });

  it("does not handle other database errors or constraints", () => {
    assert.equal(
      getSlugConflictState({
        code: "23505",
        constraint_name: "users_email_unique",
      }),
      null,
    );
    assert.equal(
      getSlugConflictState({
        code: "23503",
        constraint_name: "posts_slug_unique",
      }),
      null,
    );
    assert.equal(
      getSlugConflictState({
        message: "duplicate key value violates posts_slug_unique",
      }),
      null,
    );
  });
});
