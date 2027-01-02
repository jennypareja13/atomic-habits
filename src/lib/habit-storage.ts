export type HabitColor = "aqua" | "navy" | "amber";
export type TimeOfDay = "anytime" | "morning" | "afternoon" | "evening";

export type RepeatRule =
  | { type: "daily" }
  | { type: "weekdays"; days: number[] }
  | { type: "weekly" | "monthly" | "yearly"; target: number };

export type HabitGoal =
  | { type: "none" }
  | { type: "count" | "minutes"; target: number };

export interface HabitLog {
  status?: "done" | "skipped";
  amount?: number;
  reflection?: { type: "reason"; text: string } | { type: "alternative"; text: string; countsTowardHabit: boolean };
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: HabitColor;
  repeat: RepeatRule;
  timeOfDay: TimeOfDay;
  goal: HabitGoal;
  createdAt: string;
  endDate?: string;
  logs: Record<string, HabitLog>;
}

const STORAGE_KEY = "my-habits-v1";

export function loadHabits(): Habit[] {
  const storedValue = window.localStorage.getItem(STORAGE_KEY);
  if (!storedValue) return [];

  const parsedValue: unknown = JSON.parse(storedValue);
  if (!Array.isArray(parsedValue) || !parsedValue.every(isHabit)) {
    throw new Error("Saved habits have an unexpected format.");
  }
  return parsedValue;
}

export function saveHabits(habits: Habit[]): void {
  // Never replace data that this app cannot currently read and validate.
  loadHabits();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHabit(value: unknown): value is Habit {
  if (!isRecord(value)) return false;
  const repeat = value["repeat"];
  const goal = value["goal"];
  const logs = value["logs"];
  const color = value["color"];
  const timeOfDay = value["timeOfDay"];
  const endDate = value["endDate"];

  return (
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["icon"] === "string" &&
    (color === "aqua" || color === "navy" || color === "amber") &&
    (timeOfDay === "anytime" ||
      timeOfDay === "morning" ||
      timeOfDay === "afternoon" ||
      timeOfDay === "evening") &&
    typeof value["createdAt"] === "string" &&
    (endDate === undefined || typeof endDate === "string") &&
    isRepeatRule(repeat) &&
    isGoal(goal) &&
    isRecord(logs) &&
    Object.values(logs).every(isHabitLog)
  );
}

function isRepeatRule(value: unknown): value is RepeatRule {
  if (!isRecord(value)) return false;
  const type = value["type"];
  if (type === "daily") return true;
  if (type === "weekdays") {
    const days = value["days"];
    return (
      Array.isArray(days) &&
      days.every((day: unknown) => Number.isInteger(day) && typeof day === "number" && day >= 0 && day <= 6)
    );
  }
  return (
    (type === "weekly" || type === "monthly" || type === "yearly") &&
    Number.isInteger(value["target"]) &&
    typeof value["target"] === "number" &&
    value["target"] > 0
  );
}

function isGoal(value: unknown): value is HabitGoal {
  if (!isRecord(value)) return false;
  const type = value["type"];
  return (
    type === "none" ||
    ((type === "count" || type === "minutes") &&
      Number.isInteger(value["target"]) &&
      typeof value["target"] === "number" &&
      value["target"] > 0)
  );
}

function isHabitLog(value: unknown): value is HabitLog {
  if (!isRecord(value)) return false;
  const status = value["status"];
  const amount = value["amount"];
  return (
    (status === undefined || status === "done" || status === "skipped") &&
    (amount === undefined || (typeof amount === "number" && Number.isFinite(amount) && amount >= 0)) &&
    (value["reflection"] === undefined || isReflection(value["reflection"]))
  );
}
function isReflection(value: unknown): value is NonNullable<HabitLog["reflection"]> {
  if (!isRecord(value) || typeof value["text"] !== "string" || !value["text"].trim()) return false;
  if (value["type"] === "reason") return true;
  return value["type"] === "alternative" && typeof value["countsTowardHabit"] === "boolean";
}
