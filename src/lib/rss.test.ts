import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getRssCreatorXml } from "./rss";

describe("getRssCreatorXml", () => {
  it("emits escaped dc:creator content for an author name", () => {
    assert.equal(
      getRssCreatorXml(`A & B <Writer> "Malawi's"`),
      `<dc:creator>A &amp; B &lt;Writer&gt; &quot;Malawi&apos;s&quot;</dc:creator>`,
    );
  });

  it("omits dc:creator when there is no author", () => {
    assert.equal(getRssCreatorXml(null), "");
  });
});
