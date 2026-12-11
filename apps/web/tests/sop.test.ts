import { describe, expect, it } from "vitest";

import { countWords, CRITERION_LABELS, RUBRIC_CRITERIA } from "@/lib/sop";

describe("sop helpers", () => {
  it("counts words consistently with empty drafts", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  \n ")).toBe(0);
    expect(countWords("hello world")).toBe(2);
    expect(countWords("a  b\tc\nd")).toBe(4);
  });

  it("exposes the eight rubric criteria with human labels", () => {
    expect(RUBRIC_CRITERIA).toHaveLength(8);
    for (const key of RUBRIC_CRITERIA) {
      expect(CRITERION_LABELS[key].length).toBeGreaterThan(3);
    }
  });
});
