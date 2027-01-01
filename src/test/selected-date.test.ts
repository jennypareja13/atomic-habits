import { describe, expect, it } from "vitest";

import { getSelectedDateAfterTodayRefresh } from "@/lib/selected-date";

describe("selected date initialization", () => {
  it("sets the selected date on first load", () => {
    expect(getSelectedDateAfterTodayRefresh("", "", "2027-01-01")).toBe("2027-01-01");
  });

  it("moves the selected date forward when it was the previous today", () => {
    expect(
      getSelectedDateAfterTodayRefresh("2027-01-01", "2027-01-01", "2027-01-02"),
    ).toBe("2027-01-02");
  });

  it("preserves a historical date selected by the user", () => {
    expect(
      getSelectedDateAfterTodayRefresh("2026-12-20", "2027-01-01", "2027-01-02"),
    ).toBe("2026-12-20");
  });
});
