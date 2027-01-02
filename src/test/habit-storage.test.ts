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

  it("loads skip reflections and equivalent activity metadata", () => {
    const habit = {
      id: "habit-1", name: "Exercise", icon: "Move", color: "aqua",
      repeat: { type: "daily" }, timeOfDay: "anytime", goal: { type: "none" },
      createdAt: "2027-01-01", allowAlternatives: true,
      logs: { "2027-01-02": { status: "done", reflection: { type: "alternative", text: "Swam instead", countsTowardHabit: true } } },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([habit]));
    expect(loadHabits()).toEqual([habit]);
  });

  it("rejects malformed reflection metadata without overwriting saved data", () => {
    const original = JSON.stringify([{ id: "h", name: "Run", icon: "Move", color: "aqua", repeat: { type: "daily" }, timeOfDay: "anytime", goal: { type: "none" }, createdAt: "2027-01-01", logs: { "2027-01-02": { status: "skipped", reflection: { type: "alternative", text: "", countsTowardHabit: "yes" } } } }]);
    window.localStorage.setItem(STORAGE_KEY, original);
    expect(() => saveHabits([])).toThrow("Saved habits have an unexpected format.");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(original);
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
