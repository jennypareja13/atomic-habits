import { describe, expect, it } from "vitest";

import { getHabitStreaks, isScheduledOnDate } from "@/lib/habit-rules";
import type { Habit } from "@/lib/habit-storage";

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "habit-1",
    name: "Read",
    icon: "Read",
    color: "aqua",
    repeat: { type: "daily" },
    timeOfDay: "anytime",
    goal: { type: "none" },
    createdAt: "2027-01-04",
    logs: {},
    ...overrides,
  };
}

describe("habit schedules", () => {
  it("shows a weekday habit only on its selected days and before its end date", () => {
    const habit = makeHabit({
      repeat: { type: "weekdays", days: [1, 3] },
      endDate: "2027-01-10",
    });

    expect(isScheduledOnDate(habit, "2027-01-04")).toBe(true);
    expect(isScheduledOnDate(habit, "2027-01-05")).toBe(false);
    expect(isScheduledOnDate(habit, "2027-01-11")).toBe(false);
  });

  it("stops showing a frequency habit after its period target was reached earlier", () => {
    const habit = makeHabit({
      repeat: { type: "weekly", target: 2 },
      logs: {
        "2027-01-04": { status: "done" },
        "2027-01-05": { status: "done" },
      },
    });

    expect(isScheduledOnDate(habit, "2027-01-05")).toBe(true);
    expect(isScheduledOnDate(habit, "2027-01-06")).toBe(false);
  });
});

describe("habit streaks", () => {
  it("keeps a daily streak alive across a skipped day without counting the skip", () => {
    const habit = makeHabit({
      logs: {
        "2027-01-04": { status: "done" },
        "2027-01-05": { status: "skipped" },
        "2027-01-06": { status: "done" },
      },
    });

    expect(getHabitStreaks(habit, "2027-01-06")).toEqual({ current: 2, best: 2, unit: "day" });
  });

  it("resets a daily streak after a missed scheduled day", () => {
    const habit = makeHabit({
      logs: {
        "2027-01-04": { status: "done" },
        "2027-01-06": { status: "done" },
      },
    });

    expect(getHabitStreaks(habit, "2027-01-06")).toEqual({ current: 1, best: 1, unit: "day" });
  });

  it("counts consecutive weekly periods that reached their targets", () => {
    const habit = makeHabit({
      repeat: { type: "weekly", target: 2 },
      createdAt: "2026-12-28",
      logs: {
        "2026-12-28": { status: "done" },
        "2026-12-30": { status: "done" },
        "2027-01-04": { status: "done" },
        "2027-01-06": { status: "done" },
      },
    });

    expect(getHabitStreaks(habit, "2027-01-06")).toEqual({ current: 2, best: 2, unit: "week" });
  });

  it("counts weekly completions across different days in each period", () => {
    const habit = makeHabit({
      repeat: { type: "weekly", target: 2 },
      createdAt: "2026-12-28",
      logs: {
        "2026-12-29": { status: "done" },
        "2026-12-31": { status: "done" },
        "2027-01-05": { status: "done" },
        "2027-01-07": { status: "done" },
      },
    });
    expect(getHabitStreaks(habit, "2027-01-07")).toEqual({ current: 2, best: 2, unit: "week" });
  });

  it("counts monthly completions across different dates in each month", () => {
    const habit = makeHabit({
      repeat: { type: "monthly", target: 2 },
      createdAt: "2026-11-01",
      logs: {
        "2026-11-10": { status: "done" },
        "2026-11-20": { status: "done" },
        "2026-12-03": { status: "done" },
        "2026-12-24": { status: "done" },
      },
    });
    expect(getHabitStreaks(habit, "2026-12-24")).toEqual({ current: 2, best: 2, unit: "month" });
  });

  it("counts yearly completions across different dates in each year", () => {
    const habit = makeHabit({
      repeat: { type: "yearly", target: 2 },
      createdAt: "2025-01-01",
      logs: {
        "2025-03-15": { status: "done" },
        "2025-09-20": { status: "done" },
        "2026-02-10": { status: "done" },
        "2026-11-05": { status: "done" },
      },
    });
    expect(getHabitStreaks(habit, "2026-11-05")).toEqual({ current: 2, best: 2, unit: "year" });
  });

  it("resets a long-term streak after a completed period misses its target", () => {
    const habit = makeHabit({
      repeat: { type: "monthly", target: 2 },
      createdAt: "2026-10-01",
      logs: {
        "2026-10-10": { status: "done" },
        "2026-10-20": { status: "done" },
        "2026-12-10": { status: "done" },
        "2026-12-20": { status: "done" },
      },
    });
    expect(getHabitStreaks(habit, "2026-12-20")).toEqual({ current: 1, best: 1, unit: "month" });
  });

  it("does not break a long-term streak while the current period is still in progress", () => {
    const habit = makeHabit({
      repeat: { type: "monthly", target: 2 },
      createdAt: "2026-11-01",
      logs: {
        "2026-11-10": { status: "done" },
        "2026-11-20": { status: "done" },
        "2026-12-10": { status: "done" },
      },
    });
    expect(getHabitStreaks(habit, "2026-12-10")).toEqual({ current: 1, best: 1, unit: "month" });
  });
});
