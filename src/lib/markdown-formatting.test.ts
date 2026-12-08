import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { wrapMarkdownSelection } from "./markdown-formatting";

describe("wrapMarkdownSelection", () => {
  it("wraps a selected phrase and selects the phrase", () => {
    assert.deepEqual(
      wrapMarkdownSelection("hello world", 6, 11, "**", "bold text"),
      {
        value: "hello **world**",
        selectionStart: 8,
        selectionEnd: 13,
      },
    );
  });

  it("inserts and selects the placeholder when there is no selection", () => {
    assert.deepEqual(wrapMarkdownSelection("", 0, 0, "**", "bold text"), {
      value: "**bold text**",
      selectionStart: 2,
      selectionEnd: 11,
    });
  });

  it("wraps selection with italic markers", () => {
    assert.deepEqual(wrapMarkdownSelection("word", 0, 4, "*", "italic text"), {
      value: "*word*",
      selectionStart: 1,
      selectionEnd: 5,
    });
  });
});
