import type { Habit, HabitLog, RepeatRule } from "@/lib/habit-storage";

export function formatDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const parts = dateKey.split("-");
  const year = Number(parts[0] ?? "");
  const month = Number(parts[1] ?? "");
  const day = Number(parts[2] ?? "");
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return new Date(Number.NaN);
  }
  const parsedDate = new Date(year, month - 1, day, 12);
  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return new Date(Number.NaN);
  }
  return parsedDate;
}

export function addDays(date: Date, amount: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  result.setDate(result.getDate() + amount);
  return result;
}

export function getWeekStart(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

export function isScheduledOnDate(habit: Habit, dateKey: string): boolean {
  const date = parseDateKey(dateKey);
  if (Number.isNaN(date.getTime())) return false;
  if (dateKey < habit.createdAt || (habit.endDate && dateKey > habit.endDate)) return false;

  if (habit.repeat.type === "daily") return true;
  if (habit.repeat.type === "weekdays") return habit.repeat.days.includes(date.getDay());

  const earlierCompletions = countCompletionsInPeriod(habit, date, dateKey);
  return earlierCompletions < habit.repeat.target;
}

export function getHabitStreaks(
  habit: Habit,
  todayKey: string,
): { current: number; best: number; unit: "day" | "week" | "month" | "year" } {
  const today = parseDateKey(todayKey);
  const createdAt = parseDateKey(habit.createdAt);
  if (Number.isNaN(today.getTime()) || Number.isNaN(createdAt.getTime())) {
    return { current: 0, best: 0, unit: getStreakUnit(habit.repeat) };
  }

  const endDate = habit.endDate ? parseDateKey(habit.endDate) : today;
  const cutoff = endDate < today ? endDate : today;
  const cutoffKey = formatDateKey(cutoff);
  const startKey = habit.createdAt > cutoffKey ? cutoffKey : habit.createdAt;
  const start = parseDateKey(startKey);

  if (habit.repeat.type === "daily" || habit.repeat.type === "weekdays") {
    return {
      current: getCurrentDailyStreak(habit, cutoffKey, todayKey, start),
      best: getBestDailyStreak(habit, cutoffKey, todayKey, start),
      unit: "day",
    };
  }

  return {
    ...getPeriodStreaks(habit, cutoff, start),
    unit: habit.repeat.type === "weekly" ? "week" : habit.repeat.type === "monthly" ? "month" : "year",
  };
}

function getCurrentDailyStreak(
  habit: Habit,
  cutoffKey: string,
  todayKey: string,
  start: Date,
): number {
  let count = 0;
  let cursor = parseDateKey(cutoffKey);

  while (cursor >= start) {
    const dateKey = formatDateKey(cursor);
    if (isScheduledOnDate(habit, dateKey)) {
      const log = habit.logs[dateKey];
      if (log?.status === "done") count += 1;
      else if (log?.status !== "skipped" && dateKey !== todayKey) break;
    }
    cursor = addDays(cursor, -1);
  }
  return count;
}

function getBestDailyStreak(
  habit: Habit,
  cutoffKey: string,
  todayKey: string,
  start: Date,
): number {
  let currentRun = 0;
  let bestRun = 0;
  let cursor = start;

  while (formatDateKey(cursor) <= cutoffKey) {
    const dateKey = formatDateKey(cursor);
    if (isScheduledOnDate(habit, dateKey)) {
      const log = habit.logs[dateKey];
      if (log?.status === "done") {
        currentRun += 1;
        bestRun = Math.max(bestRun, currentRun);
      } else if (log?.status !== "skipped" && dateKey !== todayKey) {
        currentRun = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }
  return bestRun;
}

function getPeriodStreaks(
  habit: Habit,
  cutoff: Date,
  createdAt: Date,
): { current: number; best: number } {
  if (habit.repeat.type === "daily" || habit.repeat.type === "weekdays") {
    return { current: 0, best: 0 };
  }

  const repeat = habit.repeat;
  const activePeriod = getPeriodStart(cutoff, repeat.type);
  let cursor = getPeriodStart(createdAt, repeat.type);
  let run = 0;
  let best = 0;

  while (cursor <= activePeriod) {
    const periodEndExclusive = cursor < activePeriod ? getNextPeriodStart(cursor, repeat.type) : addDays(cutoff, 1);
    const completed = countCompletionsInPeriod(habit, cursor, formatDateKey(periodEndExclusive)) >= repeat.target;
    if (completed) {
      run += 1;
      best = Math.max(best, run);
    } else if (cursor < activePeriod) {
      run = 0;
    }
    cursor = getNextPeriodStart(cursor, repeat.type);
  }

  return { current: run, best };
}

function countCompletionsInPeriod(habit: Habit, periodDate: Date, beforeDateKey: string): number {
  if (habit.repeat.type === "daily" || habit.repeat.type === "weekdays") return 0;
  const targetPeriod = getPeriodStart(periodDate, habit.repeat.type);
  let count = 0;

  for (const [dateKey, log] of Object.entries(habit.logs)) {
    if (dateKey >= beforeDateKey || dateKey < habit.createdAt || log.status !== "done") continue;
    const loggedDate = parseDateKey(dateKey);
    if (Number.isNaN(loggedDate.getTime())) continue;
    if (formatDateKey(getPeriodStart(loggedDate, habit.repeat.type)) === formatDateKey(targetPeriod)) {
      count += 1;
    }
  }
  return count;
}

function getPeriodStart(date: Date, type: "weekly" | "monthly" | "yearly"): Date {
  if (type === "weekly") return getWeekStart(date);
  if (type === "monthly") return new Date(date.getFullYear(), date.getMonth(), 1, 12);
  return new Date(date.getFullYear(), 0, 1, 12);
}

function getNextPeriodStart(date: Date, type: "weekly" | "monthly" | "yearly"): Date {
  if (type === "weekly") return addDays(date, 7);
  if (type === "monthly") return new Date(date.getFullYear(), date.getMonth() + 1, 1, 12);
  return new Date(date.getFullYear() + 1, 0, 1, 12);
}

function getStreakUnit(repeat: RepeatRule): "day" | "week" | "month" | "year" {
  if (repeat.type === "daily" || repeat.type === "weekdays") return "day";
  return repeat.type === "weekly" ? "week" : repeat.type === "monthly" ? "month" : "year";
}

export function logForDate(habit: Habit, dateKey: string): HabitLog | undefined {
  return habit.logs[dateKey];
}