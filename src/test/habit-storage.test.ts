import { beforeEach, describe, expect, it } from "vitest";

import { loadHabits, saveHabits } from "@/lib/habit-storage";

const STORAGE_KEY = "my-habits-v1";

describe("habit storage safety", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("does not overwrite unreadable JSON when a save is attempted", () => {
    const originalValue = "{not valid json";
    window.localStorage.setItem(STORAGE_KEY, originalValue);

    expect(() => saveHabits([])).toThrow();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(originalValue);
  });

  it("does not overwrite structurally invalid habit data", () => {
    const originalValue = JSON.stringify([{ id: "incomplete-habit" }]);
    window.localStorage.setItem(STORAGE_KEY, originalValue);

    expect(() => saveHabits([])).toThrow("Saved habits have an unexpected format.");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(originalValue);
  });

  it("continues to save when existing stored habits are valid", () => {
    const validHabit = {
      id: "habit-1",
      name: "Read",
      icon: "Read",
      color: "aqua",
      repeat: { type: "daily" },
      timeOfDay: "anytime",
      goal: { type: "none" },
      createdAt: "2027-01-01",
      logs: {},
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([validHabit]));

    saveHabits([]);

    expect(loadHabits()).toEqual([]);
  });
});
