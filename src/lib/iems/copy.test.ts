import { describe, expect, it } from "vitest";
import { formatAvoidIfClause, formatAvoidIfList } from "./copy";
import { formatIemSoundSignature } from "./format";

describe("IEM copy helpers", () => {
  it("strips leading You want/need so FAQ sentences stay grammatical", () => {
    expect(formatAvoidIfClause("You want thick, weighty mids")).toBe(
      "thick, weighty mids",
    );
    expect(
      formatAvoidIfList(["You want thick, weighty mids", "You need a closed fit"]),
    ).toBe("thick, weighty mids; a closed fit");
  });

  it("keeps Mild V instead of lowercasing it to mild v", () => {
    expect(formatIemSoundSignature("mild-v")).toBe("Mild V");
  });
});
