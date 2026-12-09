import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPublicAuthorAttribution, isValidAuthorSlug } from "./authors";

describe("author helpers", () => {
  it("accepts valid slugs and rejects invalid route inputs", () => {
    assert.equal(isValidAuthorSlug("mary-jones"), true);
    assert.equal(isValidAuthorSlug("mary"), true);
    assert.equal(isValidAuthorSlug(""), false);
    assert.equal(isValidAuthorSlug("Mary Jones"), false);
    assert.equal(isValidAuthorSlug("../admin"), false);
    assert.equal(isValidAuthorSlug("mary--jones"), false);
    assert.equal(isValidAuthorSlug("authors"), false);
  });

  it("does not attribute posts without an author", () => {
    assert.equal(getPublicAuthorAttribution(null), null);
  });

  it("does not attribute posts to disabled authors", () => {
    assert.equal(
      getPublicAuthorAttribution(
        { displayName: "Mary Jones", slug: "mary-jones" },
        "disabled",
      ),
      null,
    );
  });
});
