import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  Apple,
  Bike,
  BookOpen,
  Brain,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  Check,
  ChefHat,
  Code,
  Coffee,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Droplets,
  Dumbbell,
  Flower2,
  Flame,
  Footprints,
  Heart,
  House,
  Languages,
  Leaf,
  Lightbulb,
  Minus,
  Moon,
  Music,
  NotebookPen,
  Palette,
  Pencil,
  PenLine,
  Pill,
  Plus,
  Salad,
  Settings,
  ShoppingBasket,
  Smile,
  Sparkles,
  Sun,
  Utensils,
  Wallet,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  addDays,
  formatDateKey,
  getHabitStreaks,
  getWeekStart,
  isScheduledOnDate,
  parseDateKey,
} from "@/lib/habit-rules";
import { getSelectedDateAfterTodayRefresh } from "@/lib/selected-date";
import {
  loadHabits,
  saveHabits,
  type Habit,
  type HabitColor,
  type HabitGoal,
  type HabitLog,
  type RepeatRule,
  type TimeOfDay,
} from "@/lib/habit-storage";

const DAY_OPTIONS = [
  { label: "Mon", fullName: "Monday", value: 1 },
  { label: "Tue", fullName: "Tuesday", value: 2 },
  { label: "Wed", fullName: "Wednesday", value: 3 },
  { label: "Thu", fullName: "Thursday", value: 4 },
  { label: "Fri", fullName: "Friday", value: 5 },
  { label: "Sat", fullName: "Saturday", value: 6 },
  { label: "Sun", fullName: "Sunday", value: 0 },
] as const;

const ICON_OPTIONS: { name: string; Icon: LucideIcon }[] = [
  { name: "Water", Icon: Droplets },
  { name: "Read", Icon: BookOpen },
  { name: "Move", Icon: Dumbbell },
  { name: "Mind", Icon: Brain },
  { name: "Write", Icon: PenLine },
  { name: "Rest", Icon: Moon },
  { name: "Activity", Icon: Activity },
  { name: "Apple", Icon: Apple },
  { name: "Bike", Icon: Bike },
  { name: "Work", Icon: BriefcaseBusiness },
  { name: "Calendar", Icon: CalendarDays },
  { name: "Camera", Icon: Camera },
  { name: "Cooking", Icon: ChefHat },
  { name: "Code", Icon: Code },
  { name: "Coffee", Icon: Coffee },
  { name: "Flowers", Icon: Flower2 },
  { name: "Walk", Icon: Footprints },
  { name: "Heart", Icon: Heart },
  { name: "Home", Icon: House },
  { name: "Language", Icon: Languages },
  { name: "Nature", Icon: Leaf },
  { name: "Ideas", Icon: Lightbulb },
  { name: "Music", Icon: Music },
  { name: "Journal", Icon: NotebookPen },
  { name: "Art", Icon: Palette },
  { name: "Health", Icon: Pill },
  { name: "Food", Icon: Salad },
  { name: "Shopping", Icon: ShoppingBasket },
  { name: "Mood", Icon: Smile },
  { name: "Sunshine", Icon: Sun },
  { name: "Meals", Icon: Utensils },
  { name: "Money", Icon: Wallet },
  { name: "Swim", Icon: Waves },
];

const COLOR_OPTIONS: { name: string; value: HabitColor; className: string }[] = [
  { name: "Aqua", value: "aqua", className: "bg-aqua" },
  { name: "Navy", value: "navy", className: "bg-navy" },
  { name: "Amber", value: "amber", className: "bg-amber" },
];

const COLOR_TONES: Record<HabitColor, string> = {
  aqua: "bg-aqua/15 text-aqua",
  navy: "bg-navy/10 text-navy",
  amber: "bg-amber/20 text-amber",
};

interface HabitFormState {
  name: string;
  icon: string;
  color: HabitColor;
  repeatType: RepeatRule["type"];
  weekdays: number[];
  repeatTarget: number;
  timeOfDay: TimeOfDay;
  goalType: HabitGoal["type"];
  goalTarget: number;
  endDate: string;
  allowAlternatives: boolean;
}

const EMPTY_FORM: HabitFormState = {
  name: "",
  icon: "Water",
  color: "aqua",
  repeatType: "daily",
  weekdays: [],
  repeatTarget: 2,
  timeOfDay: "anytime",
  goalType: "none",
  goalTarget: 1,
  endDate: "",
  allowAlternatives: false,
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atomic Habits | Personal habit tracker" },
      { name: "description", content: "Keep your habits close and track your progress, one day at a time." },
      { property: "og:title", content: "Atomic Habits" },
      { property: "og:description", content: "A simple personal habit tracker." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [todayKey, setTodayKey] = useState("");
  const [hasLoaded, setHasLoaded] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [formState, setFormState] = useState<HabitFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [skipHabitId, setSkipHabitId] = useState<string | null>(null);
  const [reflectionType, setReflectionType] = useState<"reason" | "alternative">("reason");
  const [reflectionText, setReflectionText] = useState("");
  const [activeScreen, setActiveScreen] = useState<"today" | "week" | "streaks" | "settings">("today");
  const todayRef = useRef("");

  useEffect(() => {
    try {
      setHabits(loadHabits());
      setStorageReady(true);
    } catch {
      setStorageError(
        "Your saved habits could not be opened. Check your browser storage settings, then reload.",
      );
    }

    const refreshToday = () => {
      const currentToday = formatDateKey(new Date());
      const previousToday = todayRef.current;

      setSelectedDate((currentDate) =>
        getSelectedDateAfterTodayRefresh(currentDate, previousToday, currentToday),
      );
      todayRef.current = currentToday;
      setTodayKey(currentToday);
    };

    refreshToday();
    window.addEventListener("focus", refreshToday);
    setHasLoaded(true);

    return () => window.removeEventListener("focus", refreshToday);
  }, []);

  if (!hasLoaded || !todayKey || !selectedDate) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center px-5">
        <p className="text-sm text-muted-foreground">Opening your habits…</p>
      </main>
    );
  }

  const selectedDateObject = parseDateKey(selectedDate);
  const todayObject = parseDateKey(todayKey);
  const isSelectedToday = selectedDate === todayKey;
  const weekStart = getWeekStart(selectedDateObject);
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const nextWeekStart = addDays(weekStart, 7);
  const isNextWeekDisabled =
    formatDateKey(nextWeekStart) > formatDateKey(getWeekStart(todayObject));
  const visibleHabits = habits.filter((habit) => isScheduledOnDate(habit, selectedDate));
  const completedCount = visibleHabits.filter(
    (habit) => habit.logs[selectedDate]?.status === "done",
  ).length;
  const progressPercent =
    visibleHabits.length === 0 ? 0 : Math.round((completedCount / visibleHabits.length) * 100);

  function persistHabits(nextHabits: Habit[]) {
    if (!storageReady) return false;
    try {
      saveHabits(nextHabits);
      setHabits(nextHabits);
      setStorageError("");
      return true;
    } catch {
      setStorageError(
        "Your browser could not save that change. Check that site storage is available, then try again.",
      );
      return false;
    }
  }

  function openAddDialog() {
    setEditingHabitId(null);
    setFormState(EMPTY_FORM);
    setFormError("");
    setDialogOpen(true);
  }

  function openEditDialog(habit: Habit) {
    setEditingHabitId(habit.id);
    setFormState({
      name: habit.name,
      icon: habit.icon,
      color: habit.color,
      repeatType: habit.repeat.type,
      weekdays: habit.repeat.type === "weekdays" ? [...habit.repeat.days] : [],
      repeatTarget:
        habit.repeat.type === "weekly" ||
        habit.repeat.type === "monthly" ||
        habit.repeat.type === "yearly"
          ? habit.repeat.target
          : 2,
      timeOfDay: habit.timeOfDay,
      goalType: habit.goal.type,
      goalTarget: habit.goal.type === "none" ? 1 : habit.goal.target,
      endDate: habit.endDate ?? "",
      allowAlternatives: habit.allowAlternatives ?? false,
    });
    setFormError("");
    setDialogOpen(true);
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = formState.name.trim();

    if (!trimmedName) {
      setFormError("Add a name for this habit.");
      return;
    }
    if (formState.repeatType === "weekdays" && formState.weekdays.length === 0) {
      setFormError("Choose at least one day of the week.");
      return;
    }
    if (formState.repeatType !== "daily" && formState.repeatType !== "weekdays") {
      const maximum =
        formState.repeatType === "weekly" ? 7 : formState.repeatType === "monthly" ? 31 : 366;
      if (!Number.isInteger(formState.repeatTarget) || formState.repeatTarget < 1 || formState.repeatTarget > maximum) {
        setFormError(`Enter a number from 1 to ${maximum}.`);
        return;
      }
    }
    if (formState.goalType !== "none" && (!Number.isInteger(formState.goalTarget) || formState.goalTarget < 1)) {
      setFormError("Enter a goal of at least 1.");
      return;
    }

    const existingHabit = habits.find((habit) => habit.id === editingHabitId);
    const repeat: RepeatRule =
      formState.repeatType === "daily"
        ? { type: "daily" }
        : formState.repeatType === "weekdays"
          ? { type: "weekdays", days: [...formState.weekdays].sort((a, b) => a - b) }
          : { type: formState.repeatType, target: formState.repeatTarget };
    const goal: HabitGoal =
      formState.goalType === "none"
        ? { type: "none" }
        : { type: formState.goalType, target: formState.goalTarget };
    const nextHabit: Habit = {
      id: existingHabit?.id ?? crypto.randomUUID(),
      name: trimmedName,
      icon: formState.icon,
      color: formState.color,
      repeat,
      timeOfDay: formState.timeOfDay,
      goal,
      createdAt: existingHabit?.createdAt ?? todayKey,
      logs: existingHabit?.logs ?? {},
      allowAlternatives: formState.allowAlternatives,
      ...(formState.endDate ? { endDate: formState.endDate } : {}),
    };
    const nextHabits = existingHabit
      ? habits.map((habit) => (habit.id === existingHabit.id ? nextHabit : habit))
      : [...habits, nextHabit];

    if (persistHabits(nextHabits)) setDialogOpen(false);
  }

  function updateHabitLog(habitId: string, entry?: HabitLog) {
    const nextHabits = habits.map((habit) => {
      if (habit.id !== habitId) return habit;
      const logs = { ...habit.logs };
      if (entry?.status || entry?.amount !== undefined) {
        logs[selectedDate] = entry;
      } else {
        delete logs[selectedDate];
      }
      return { ...habit, logs };
    });
    persistHabits(nextHabits);
  }

  function toggleDone(habit: Habit) {
    if (habit.logs[selectedDate]?.status === "done") {
      updateHabitLog(habit.id);
    } else {
      updateHabitLog(habit.id, { status: "done" });
    }
  }

  function adjustProgress(habit: Habit, adjustment: number) {
    if (habit.goal.type === "none") return;
    const currentAmount = habit.logs[selectedDate]?.amount ?? 0;
    const step = habit.goal.type === "minutes" ? 5 : 1;
    const nextAmount = Math.max(0, Math.min(habit.goal.target, currentAmount + adjustment * step));
    if (nextAmount === currentAmount) return;
    const entry: HabitLog =
      nextAmount >= habit.goal.target
        ? { status: "done", amount: nextAmount }
        : nextAmount > 0
          ? { amount: nextAmount }
          : {};
    updateHabitLog(habit.id, entry);
  }

  function toggleSkip(habit: Habit) {
    if (habit.logs[selectedDate]?.status === "skipped") {
      updateHabitLog(habit.id);
      return;
    }
    setSkipHabitId(habit.id);
    setReflectionType("reason");
    setReflectionText("");
  }

  function saveSkipReflection() {
    const habit = habits.find((item) => item.id === skipHabitId);
    const text = reflectionText.trim();
    if (!habit || !text) return;
    if (reflectionType === "alternative") {
      const countsTowardHabit = habit.allowAlternatives ?? false;
      updateHabitLog(habit.id, {
        status: countsTowardHabit ? "done" : "skipped",
        ...(countsTowardHabit && habit.goal.type !== "none" ? { amount: habit.goal.target } : {}),
        reflection: { type: "alternative", text, countsTowardHabit },
      });
    } else {
      updateHabitLog(habit.id, { status: "skipped", reflection: { type: "reason", text } });
    }
    setSkipHabitId(null);
  }

  function deleteEditingHabit() {
    const habitToDelete = habits.find((habit) => habit.id === editingHabitId);
    if (!habitToDelete) return;
    const confirmed = window.confirm(`Delete “${habitToDelete.name}” and its history?`);
    if (!confirmed) return;
    if (persistHabits(habits.filter((habit) => habit.id !== habitToDelete.id))) {
      setDialogOpen(false);
    }
  }

  function changeForm<K extends keyof HabitFormState>(key: K, value: HabitFormState[K]) {
    setFormState((current) => ({ ...current, [key]: value }));
  }

  const rangeLabel = `${formatDateDisplay(formatDateKey(weekDates[0] ?? selectedDateObject))} – ${formatDateDisplay(formatDateKey(weekDates[6] ?? selectedDateObject))}`;

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-5 pb-28 pt-6 sm:px-8 sm:pb-12 sm:pt-10">
      <header className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-aqua/15 text-aqua">
            <Check aria-hidden="true" className="size-6" strokeWidth={3} />
          </div>
          <span className="truncate text-lg font-bold tracking-tight text-navy">Atomic Habits</span>
        </div>
        <Button
          type="button"
          onClick={openAddDialog}
          className="h-11 shrink-0 rounded-2xl bg-amber px-4 font-semibold text-navy shadow-none hover:bg-amber/90"
        >
          <Plus aria-hidden="true" className="size-4" />
          Add habit
        </Button>
      </header>

      <nav aria-label="Main navigation" className="fixed bottom-0 left-0 right-0 z-30 border-t border-navy/10 bg-background/95 px-3 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur sm:static sm:mx-0 sm:mt-5 sm:rounded-2xl sm:border sm:px-2 sm:pb-2">
        <div className="grid grid-cols-4 gap-1">
          {([
            { id: "today", label: "Today", Icon: CalendarDays },
            { id: "week", label: "This week", Icon: CalendarDays },
            { id: "streaks", label: "Streaks", Icon: Flame },
            { id: "settings", label: "Settings", Icon: Settings },
          ] as const).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveScreen(id)}
              aria-current={activeScreen === id ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-aqua sm:flex-row sm:gap-2 sm:text-sm ${activeScreen === id ? "bg-navy text-background" : "text-muted-foreground hover:bg-aqua/10 hover:text-navy"}`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {storageError && (
        <div className="mt-6 rounded-2xl border border-amber/60 bg-amber/15 px-4 py-3 text-sm text-navy" role="alert">
          {storageError}
        </div>
      )}

      {activeScreen === "today" && (
        <>
          <section className="mt-8 sm:mt-10">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-aqua">
              <Sparkles aria-hidden="true" className="size-4" />
              Your own pace, every day
            </p>
            <h1 className="max-w-xl text-3xl font-bold leading-tight tracking-tight text-navy sm:text-4xl">
              Make room for good habits.
            </h1>
            <p className="mt-3 max-w-lg text-base leading-7 text-muted-foreground">
              A small step today is still a step forward.
            </p>
          </section>

          <section aria-label="Choose a day" className="mt-8 rounded-3xl border border-navy/10 bg-card p-4 sm:mt-10 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Your week</p>
                <p className="mt-1 truncate text-sm font-medium text-navy">{rangeLabel}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {!isSelectedToday && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedDate(todayKey)} className="mr-1 h-9 rounded-xl px-2 text-xs text-navy shadow-none hover:bg-aqua/15">Today</Button>
                )}
                <Button type="button" variant="ghost" size="icon" aria-label="Previous week" onClick={() => setSelectedDate(formatDateKey(addDays(parseDateKey(selectedDate), -7)))} className="size-9 rounded-xl text-navy shadow-none hover:bg-aqua/15">
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Next week" disabled={isNextWeekDisabled} onClick={() => { const nextDate = addDays(parseDateKey(selectedDate), 7); setSelectedDate(formatDateKey(nextDate) > todayKey ? todayKey : formatDateKey(nextDate)); }} className="size-9 rounded-xl text-navy shadow-none hover:bg-aqua/15">
                  <ChevronRight aria-hidden="true" className="size-5" />
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {weekDates.map((date) => {
                const dateKey = formatDateKey(date);
                const isSelected = dateKey === selectedDate;
                const isFuture = dateKey > todayKey;
                const dayName = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(date);
                const shortDay = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
                return (
                  <button key={dateKey} type="button" aria-label={`${dayName} ${formatDateDisplay(dateKey)}`} aria-pressed={isSelected} disabled={isFuture} onClick={() => setSelectedDate(dateKey)} className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-center transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-aqua disabled:cursor-not-allowed disabled:opacity-35 ${isSelected ? "bg-navy text-background" : "text-navy hover:bg-aqua/15"}`}>
                    <span className="text-[11px] font-medium sm:text-xs">{shortDay}</span>
                    <span className="text-sm font-bold tabular-nums sm:text-base">{date.getDate()}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-navy/10 pt-4">
              <div>
                <h2 className="text-base font-semibold text-navy">{isSelectedToday ? "Today" : new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(selectedDateObject)}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{formatDateDisplay(selectedDate)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-navy">{completedCount} of {visibleHabits.length} done</p>
                <p className="mt-0.5 text-xs text-muted-foreground">for this day</p>
              </div>
            </div>
            <div role="progressbar" aria-label="Daily progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent} className="mt-3 h-2 overflow-hidden rounded-full bg-navy/10">
              <div className="h-full rounded-full bg-aqua transition-[width]" style={{ width: `${progressPercent}%` }} />
            </div>
          </section>

          <section className="mt-8 sm:mt-10">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-navy">Your habits</h2>
                <p className="mt-1 text-sm text-muted-foreground">{isSelectedToday ? "A little progress counts." : "Showing habits scheduled for this day."}</p>
              </div>
            </div>
            {visibleHabits.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-navy/20 px-5 py-10 text-center sm:py-12">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-aqua/15 text-aqua"><CircleCheck aria-hidden="true" className="size-6" /></div>
                <h3 className="mt-4 text-base font-semibold text-navy">{habits.length === 0 ? "Start with one small habit" : "Nothing scheduled for this day"}</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{habits.length === 0 ? "Add a habit and choose when you want it to show up." : "Your habits appear here only on days they are scheduled."}</p>
                {habits.length === 0 && <Button type="button" onClick={openAddDialog} className="mt-5 h-11 rounded-2xl bg-amber px-5 font-semibold text-navy shadow-none hover:bg-amber/90"><Plus aria-hidden="true" className="size-4" />Add your first habit</Button>}
              </div>
            ) : (
              <div className="space-y-6">
                {(["morning", "afternoon", "evening", "anytime"] as const).map((period) => {
                  const periodHabits = visibleHabits.filter((habit) => habit.timeOfDay === period);
                  if (periodHabits.length === 0) return null;
                  const PeriodIcon = period === "morning" ? Sun : period === "afternoon" ? Activity : period === "evening" ? Moon : Clock3;
                  return (
                    <section key={period} aria-label={formatTimeOfDay(period)}>
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy"><PeriodIcon aria-hidden="true" className="size-4 text-aqua" />{formatTimeOfDay(period)}</h3>
                      <div className="space-y-3">
                        {periodHabits.map((habit) => <HabitCard key={habit.id} habit={habit} selectedDate={selectedDate} todayKey={todayKey} onEdit={() => openEditDialog(habit)} onToggleDone={() => toggleDone(habit)} onAdjustProgress={(adjustment) => adjustProgress(habit, adjustment)} onToggleSkip={() => toggleSkip(habit)} />)}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {activeScreen === "week" && (
        <section className="mt-8">
          <div className="mb-6">
            <p className="text-sm font-semibold text-aqua">Your consistency at a glance</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy">This week</h1>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">{rangeLabel}. Select a day to open its checklist.</p>
              <div className="flex shrink-0 gap-1">
                <Button type="button" size="icon" variant="ghost" aria-label="Previous week" onClick={() => setSelectedDate(formatDateKey(addDays(parseDateKey(selectedDate), -7)))} className="size-9 rounded-xl text-navy shadow-none hover:bg-aqua/15"><ChevronLeft aria-hidden="true" className="size-4" /></Button>
                <Button type="button" size="icon" variant="ghost" aria-label="Next week" disabled={isNextWeekDisabled} onClick={() => { const nextDate = addDays(parseDateKey(selectedDate), 7); setSelectedDate(formatDateKey(nextDate) > todayKey ? todayKey : formatDateKey(nextDate)); }} className="size-9 rounded-xl text-navy shadow-none hover:bg-aqua/15"><ChevronRight aria-hidden="true" className="size-4" /></Button>
              </div>
            </div>
          </div>
          <div className="mb-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-navy/10 bg-card p-3"><p className="text-xs text-muted-foreground">Scheduled</p><p className="mt-1 text-2xl font-bold text-navy">{weekDates.reduce((sum, date) => sum + habits.filter((habit) => isScheduledOnDate(habit, formatDateKey(date))).length, 0)}</p></div>
            <div className="rounded-2xl border border-navy/10 bg-card p-3"><p className="text-xs text-muted-foreground">Completed</p><p className="mt-1 text-2xl font-bold text-navy">{weekDates.reduce((sum, date) => sum + habits.filter((habit) => habit.logs[formatDateKey(date)]?.status === "done").length, 0)}</p></div>
            <div className="rounded-2xl border border-navy/10 bg-card p-3"><p className="text-xs text-muted-foreground">Habits</p><p className="mt-1 text-2xl font-bold text-navy">{habits.length}</p></div>
          </div>
          {habits.length === 0 ? <div className="rounded-3xl border border-dashed border-navy/20 p-8 text-center text-sm text-muted-foreground">Add your first habit to see your weekly progress.</div> : (
            <div className="space-y-3">
              {habits.map((habit) => {
                const Icon = getIconComponent(habit.icon);
                const days = weekDates.map((date) => {
                  const key = formatDateKey(date);
                  return { key, done: habit.logs[key]?.status === "done", skipped: habit.logs[key]?.status === "skipped", scheduled: isScheduledOnDate(habit, key), future: key > todayKey };
                });
                const doneCount = days.filter((day) => day.done).length;
                return (
                  <article key={habit.id} className="rounded-3xl border border-navy/10 bg-card p-4 sm:p-5">
                    <div className="mb-4 flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${COLOR_TONES[habit.color]}`}><Icon aria-hidden="true" className="size-5" /></div><div className="min-w-0"><h2 className="truncate text-sm font-semibold text-navy">{habit.name}</h2><p className="text-xs text-muted-foreground">{doneCount} completed this week</p></div></div><Button type="button" size="sm" variant="ghost" onClick={() => openEditDialog(habit)} className="rounded-xl text-navy shadow-none">Edit</Button></div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {days.map((day, index) => <button key={day.key} type="button" disabled={day.future || !day.scheduled} onClick={() => { setSelectedDate(day.key); setActiveScreen("today"); }} aria-label={`${DAY_OPTIONS[index]?.fullName ?? day.key}: ${day.done ? "done" : day.skipped ? "skipped" : day.scheduled ? "not completed" : "not scheduled"}`} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-aqua disabled:opacity-35 ${day.done ? "bg-aqua text-navy" : day.skipped ? "bg-navy/10 text-muted-foreground" : day.scheduled ? "border border-navy/15 text-navy hover:bg-aqua/10" : "bg-navy/5 text-muted-foreground"}`}><span>{DAY_OPTIONS[index]?.label}</span><span>{day.done ? "✓" : day.skipped ? "–" : day.scheduled && !day.future ? "○" : "·"}</span></button>)}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeScreen === "streaks" && (
        <section className="mt-8">
          <div className="mb-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber"><Flame aria-hidden="true" className="size-4" />Keep showing up</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy">Your streaks</h1>
            <p className="mt-2 text-sm text-muted-foreground">See your current runs and the personal bests you've built.</p>
          </div>
          {habits.length === 0 ? <div className="rounded-3xl border border-dashed border-navy/20 p-8 text-center text-sm text-muted-foreground">Your streaks will appear after you add a habit.</div> : (
            <div className="space-y-3">
              {habits.map((habit) => {
                const Icon = getIconComponent(habit.icon);
                const streak = getHabitStreaks(habit, todayKey);
                return <article key={habit.id} className="rounded-3xl border border-navy/10 bg-card p-4 sm:p-5"><div className="flex items-center gap-3"><div className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${COLOR_TONES[habit.color]}`}><Icon aria-hidden="true" className="size-5" /></div><div className="min-w-0 flex-1"><h2 className="truncate font-semibold text-navy">{habit.name}</h2><p className="text-xs text-muted-foreground">Tracked by {streak.unit}</p></div><Button type="button" variant="ghost" size="icon" aria-label={`Edit ${habit.name}`} onClick={() => openEditDialog(habit)} className="rounded-xl text-navy shadow-none"><Pencil aria-hidden="true" className="size-4" /></Button></div><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-amber/15 p-3"><p className="flex items-center gap-1.5 text-xs font-medium text-navy"><Flame aria-hidden="true" className="size-4 text-amber" />Current</p><p className="mt-1 text-2xl font-bold tabular-nums text-navy">{streak.current} <span className="text-xs font-medium">{streak.unit}{streak.current === 1 ? "" : "s"}</span></p></div><div className="rounded-2xl bg-aqua/15 p-3"><p className="text-xs font-medium text-navy">Personal best</p><p className="mt-1 text-2xl font-bold tabular-nums text-navy">{streak.best} <span className="text-xs font-medium">{streak.unit}{streak.best === 1 ? "" : "s"}</span></p></div></div></article>;
              })}
            </div>
          )}
        </section>
      )}

      {activeScreen === "settings" && (
        <section className="mt-8">
          <div className="mb-6"><p className="text-sm font-semibold text-aqua">Make the tracker yours</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-navy">Settings</h1><p className="mt-2 text-sm text-muted-foreground">Manage your habits and see how your data is stored.</p></div>
          <article className="rounded-3xl border border-navy/10 bg-card p-5"><h2 className="font-semibold text-navy">Your habits</h2><p className="mt-1 text-sm text-muted-foreground">{habits.length} {habits.length === 1 ? "habit" : "habits"} saved on this device.</p><Button type="button" onClick={openAddDialog} className="mt-4 h-10 rounded-xl bg-navy px-4 text-background shadow-none hover:bg-navy/90"><Plus aria-hidden="true" className="size-4" />Add a habit</Button></article>
          <article className="mt-3 rounded-3xl border border-navy/10 bg-card p-5"><h2 className="font-semibold text-navy">Data storage</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Your habit list and completion history are stored in this browser on this device. Clearing this site's browser data can remove your saved habits.</p></article>
          {habits.length > 0 && <article className="mt-3 rounded-3xl border border-navy/10 bg-card p-5"><h2 className="font-semibold text-navy">Manage habits</h2><div className="mt-3 divide-y divide-navy/10">{habits.map((habit) => { const Icon = getIconComponent(habit.icon); return <button key={habit.id} type="button" onClick={() => openEditDialog(habit)} className="flex w-full items-center gap-3 py-3 text-left"><span className={`flex size-9 items-center justify-center rounded-xl ${COLOR_TONES[habit.color]}`}><Icon aria-hidden="true" className="size-4" /></span><span className="min-w-0 flex-1 truncate text-sm font-medium text-navy">{habit.name}</span><Pencil aria-hidden="true" className="size-4 text-muted-foreground" /></button>; })}</div></article>}
        </section>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setFormError("");
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-navy/15 bg-background p-5 shadow-none sm:p-7">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-xl font-bold text-navy">
              {editingHabitId ? "Edit habit" : "Add a habit"}
            </DialogTitle>
            <DialogDescription className="leading-6 text-muted-foreground">
              Choose a name and a schedule that feels right for you.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-5">
            <Field label="Habit name" htmlFor="habit-name">
              <Input
                id="habit-name"
                autoFocus
                maxLength={60}
                value={formState.name}
                onChange={(event) => changeForm("name", event.target.value)}
                placeholder="For example, read a few pages"
                className="h-11 rounded-xl border-navy/20 text-navy shadow-none placeholder:text-muted-foreground/70"
              />
            </Field>

            <Field label="Icon">
              <div className="grid grid-cols-8 gap-2 sm:grid-cols-10">
                {ICON_OPTIONS.map(({ name, Icon }) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={`${name} icon`}
                    aria-pressed={formState.icon === name}
                    onClick={() => changeForm("icon", name)}
                    className={`flex h-12 items-center justify-center rounded-xl border text-navy focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-aqua ${
                      formState.icon === name
                        ? "border-aqua bg-aqua/15"
                        : "border-navy/15 hover:bg-aqua/10"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Color">
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    aria-label={`${color.name} color`}
                    aria-pressed={formState.color === color.value}
                    onClick={() => changeForm("color", color.value)}
                    className={`inline-flex h-10 items-center gap-2 rounded-full border px-3 text-sm text-navy focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-aqua ${
                      formState.color === color.value
                        ? "border-navy/40 bg-navy/5"
                        : "border-navy/15 hover:bg-navy/5"
                    }`}
                  >
                    <span className={`size-3 rounded-full ${color.className}`} />
                    {color.name}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Repeat" htmlFor="repeat-type">
              <Select
                value={formState.repeatType}
                onValueChange={(value) => {
                  if (
                    value === "daily" ||
                    value === "weekdays" ||
                    value === "weekly" ||
                    value === "monthly" ||
                    value === "yearly"
                  ) {
                    changeForm("repeatType", value);
                  }
                }}
              >
                <SelectTrigger
                  id="repeat-type"
                  className="h-11 rounded-xl border-navy/20 text-navy shadow-none"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-navy/15 bg-background text-navy shadow-none">
                  <SelectItem value="daily">Every day</SelectItem>
                  <SelectItem value="weekdays">Specific weekdays</SelectItem>
                  <SelectItem value="weekly">Times per week</SelectItem>
                  <SelectItem value="monthly">Times per month</SelectItem>
                  <SelectItem value="yearly">Times per year</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            {formState.repeatType === "weekdays" && (
              <Field label="Days of the week">
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {DAY_OPTIONS.map((day) => {
                    const isSelected = formState.weekdays.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        aria-label={day.fullName}
                        aria-pressed={isSelected}
                        onClick={() => {
                          const weekdays = isSelected
                            ? formState.weekdays.filter((value) => value !== day.value)
                            : [...formState.weekdays, day.value];
                          changeForm("weekdays", weekdays);
                        }}
                        className={`h-10 rounded-xl border text-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-aqua ${
                          isSelected
                            ? "border-aqua bg-aqua/15 text-navy"
                            : "border-navy/15 text-muted-foreground hover:bg-aqua/10"
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </Field>
            )}

            {formState.repeatType !== "daily" && formState.repeatType !== "weekdays" && (
              <Field label={`How many times per ${formState.repeatType === "weekly" ? "week" : formState.repeatType === "monthly" ? "month" : "year"}`} htmlFor="repeat-target">
                <Input
                  id="repeat-target"
                  type="number"
                  min={1}
                  max={formState.repeatType === "weekly" ? 7 : formState.repeatType === "monthly" ? 31 : 366}
                  step={1}
                  value={formState.repeatTarget}
                  onChange={(event) => changeForm("repeatTarget", Number(event.target.value))}
                  className="h-11 rounded-xl border-navy/20 text-navy shadow-none"
                />
              </Field>
            )}

            <Field label="Time of day" htmlFor="time-of-day">
              <Select
                value={formState.timeOfDay}
                onValueChange={(value) => {
                  if (value === "anytime" || value === "morning" || value === "afternoon" || value === "evening") {
                    changeForm("timeOfDay", value);
                  }
                }}
              >
                <SelectTrigger
                  id="time-of-day"
                  className="h-11 rounded-xl border-navy/20 text-navy shadow-none"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-navy/15 bg-background text-navy shadow-none">
                  <SelectItem value="anytime">Anytime</SelectItem>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="afternoon">Afternoon</SelectItem>
                  <SelectItem value="evening">Evening</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Goal" htmlFor="goal-type">
              <Select
                value={formState.goalType}
                onValueChange={(value) => {
                  if (value === "none" || value === "count" || value === "minutes") {
                    changeForm("goalType", value);
                  }
                }}
              >
                <SelectTrigger
                  id="goal-type"
                  className="h-11 rounded-xl border-navy/20 text-navy shadow-none"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-navy/15 bg-background text-navy shadow-none">
                  <SelectItem value="none">No goal</SelectItem>
                  <SelectItem value="count">Count</SelectItem>
                  <SelectItem value="minutes">Minutes</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            {formState.goalType !== "none" && (
              <Field
                label={formState.goalType === "count" ? "Count goal" : "Minutes goal"}
                htmlFor="goal-target"
              >
                <Input
                  id="goal-target"
                  type="number"
                  min={1}
                  step={1}
                  value={formState.goalTarget}
                  onChange={(event) => changeForm("goalTarget", Number(event.target.value))}
                  className="h-11 rounded-xl border-navy/20 text-navy shadow-none"
                />
              </Field>
            )}

            <label className="flex items-start gap-3 rounded-2xl border border-navy/10 p-3 text-sm text-navy">
              <input type="checkbox" checked={formState.allowAlternatives} onChange={(event) => changeForm("allowAlternatives", event.target.checked)} className="mt-1 size-4 accent-[#38B2AC]" />
              <span><span className="block font-semibold">Allow equivalent activities</span><span className="mt-1 block text-xs text-muted-foreground">An alternative can count toward this habit's progress and streak. Turn this off for specific habits such as running practice.</span></span>
            </label>

            <Field label="End date (optional)" htmlFor="end-date">
              <Input
                id="end-date"
                type="date"
                value={formState.endDate}
                onChange={(event) => changeForm("endDate", event.target.value)}
                min={editingHabitId ? undefined : todayKey}
                className="h-11 rounded-xl border-navy/20 text-navy shadow-none"
              />
            </Field>

            {formError && <p className="text-sm font-medium text-navy" role="alert">{formError}</p>}

            <div className="flex flex-col-reverse gap-2 border-t border-navy/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
              {editingHabitId ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={deleteEditingHabit}
                  className="h-10 justify-start rounded-xl px-3 text-navy shadow-none hover:bg-amber/20"
                >
                  Delete habit
                </Button>
              ) : <span />}
              <div className="flex gap-2 sm:justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDialogOpen(false)}
                  className="h-11 flex-1 rounded-xl px-4 text-navy shadow-none hover:bg-navy/5 sm:flex-none"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-11 flex-1 rounded-xl bg-navy px-5 text-background shadow-none hover:bg-navy/90 sm:flex-none"
                >
                  {editingHabitId ? "Save changes" : "Save habit"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={skipHabitId !== null} onOpenChange={(open) => { if (!open) setSkipHabitId(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto rounded-3xl border-navy/10 bg-background text-navy sm:max-w-md">
          <DialogHeader>
            <DialogTitle>What happened today?</DialogTitle>
            <DialogDescription>You can share why you couldn't do it or what you did instead.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={reflectionType === "reason" ? "default" : "outline"} onClick={() => setReflectionType("reason")} className="h-auto min-h-11 rounded-xl px-2 py-3 text-xs">I couldn't do it</Button>
              <Button type="button" variant={reflectionType === "alternative" ? "default" : "outline"} onClick={() => setReflectionType("alternative")} className="h-auto min-h-11 rounded-xl px-2 py-3 text-xs">I did something else</Button>
            </div>
            <label htmlFor="skip-reflection" className="block text-sm font-semibold">{reflectionType === "reason" ? "Why did you skip?" : "What did you do instead?"}</label>
            <textarea id="skip-reflection" value={reflectionText} onChange={(event) => setReflectionText(event.target.value)} rows={3} maxLength={300} placeholder={reflectionType === "reason" ? "I got sick, it was raining, or something unexpected came up..." : "I went swimming instead of running..."} className="w-full resize-y rounded-xl border border-navy/20 bg-background p-3 text-sm text-navy outline-none focus-visible:ring-2 focus-visible:ring-aqua" />
            {reflectionType === "alternative" && (
              <p className="rounded-xl bg-aqua/10 p-3 text-xs text-navy">{habits.find((item) => item.id === skipHabitId)?.allowAlternatives ? "This habit allows equivalent activities, so this will count toward its progress and streak." : "This habit does not allow equivalent activities yet. Your alternative will be recorded, but won't count toward its progress or streak. You can change this in Edit habit."}</p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setSkipHabitId(null)} className="rounded-xl">Cancel</Button>
              <Button type="button" disabled={!reflectionText.trim()} onClick={saveSkipReflection} className="rounded-xl bg-navy text-background hover:bg-navy/90">Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function HabitCard({
  habit,
  selectedDate,
  todayKey,
  onEdit,
  onToggleDone,
  onAdjustProgress,
  onToggleSkip,
}: {
  habit: Habit;
  selectedDate: string;
  todayKey: string;
  onEdit: () => void;
  onToggleDone: () => void;
  onAdjustProgress: (adjustment: number) => void;
  onToggleSkip: () => void;
}) {
  const Icon = getIconComponent(habit.icon);
  const log = habit.logs[selectedDate];
  const isDone = log?.status === "done";
  const isSkipped = log?.status === "skipped";
  const streaks = getHabitStreaks(habit, todayKey);
  const tone = COLOR_TONES[habit.color] ?? COLOR_TONES.aqua;
  const unit = habit.goal.type === "minutes" ? "min" : "count";
  const amount = log?.amount ?? 0;

  return (
    <article className={`rounded-3xl border p-4 transition-colors sm:p-5 ${isDone ? "border-aqua/50 bg-aqua/5" : "border-navy/10 bg-card"}`}>
      <div className="flex items-start gap-3">
        <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
          <Icon aria-hidden="true" className="size-6" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-navy">{habit.name}</h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                <Clock3 aria-hidden="true" className="size-3.5 shrink-0" />
                <span>{formatTimeOfDay(habit.timeOfDay)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatSchedule(habit.repeat)}</span>
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${habit.name}`}
              onClick={onEdit}
              className="size-9 rounded-xl text-navy shadow-none hover:bg-aqua/15"
            >
              <Pencil aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-navy">
            <Flame aria-hidden="true" className="size-4 text-amber" />
            {streaks.current} {streakUnit(streaks.current, streaks.unit)}
          </span>
          <span className="text-xs text-muted-foreground">
            Best: {streaks.best} {streakUnit(streaks.best, streaks.unit)}
          </span>
        </div>
        {isDone ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-aqua/15 px-2.5 py-1 text-xs font-semibold text-navy">
            <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
            Done
          </span>
        ) : isSkipped ? (
          <span className="rounded-full bg-navy/5 px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Skipped
          </span>
        ) : null}
      </div>

      {log?.reflection && (
        <div className="mt-3 rounded-2xl bg-navy/5 px-3 py-2 text-sm text-navy">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{log.reflection.type === "reason" ? "Why you skipped" : log.reflection.countsTowardHabit ? "Alternative activity · counts" : "Alternative activity · recorded only"}</p>
          <p className="mt-1">{log.reflection.text}</p>
        </div>
      )}

      {habit.goal.type === "none" ? (
        <div className="mt-4 flex items-center gap-2">
          <Button
            type="button"
            onClick={onToggleDone}
            className={`h-11 flex-1 rounded-xl font-semibold shadow-none ${isDone ? "bg-aqua text-navy hover:bg-aqua/85" : "bg-navy text-background hover:bg-navy/90"}`}
            aria-label={isDone ? `Mark ${habit.name} as not done` : `Mark ${habit.name} as done`}
          >
            <CircleCheck aria-hidden="true" className="size-4" />
            {isDone ? "Done for this day" : "Mark as done"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onToggleSkip}
            className="h-11 rounded-xl px-3 text-xs font-medium text-navy shadow-none hover:bg-navy/5"
          >
            {isSkipped ? "Undo skip" : "Skip this day"}
          </Button>
        </div>
      ) : (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-navy">Progress</span>
            <span className="tabular-nums text-muted-foreground">
              {amount} / {habit.goal.target} {unit}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`${habit.name} progress`}
            aria-valuemin={0}
            aria-valuemax={habit.goal.target}
            aria-valuenow={Math.min(amount, habit.goal.target)}
            className="h-2 overflow-hidden rounded-full bg-navy/10"
          >
            <div
              className="h-full rounded-full bg-aqua transition-[width]"
              style={{ width: `${Math.min(100, Math.round((amount / habit.goal.target) * 100))}%` }}
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Decrease ${habit.name} progress`}
              disabled={amount === 0}
              onClick={() => onAdjustProgress(-1)}
              className="size-10 rounded-xl border border-navy/15 text-navy shadow-none hover:bg-navy/5"
            >
              <Minus aria-hidden="true" className="size-4" />
            </Button>
            <Button
              type="button"
              aria-label={`Add to ${habit.name} progress`}
              disabled={amount >= habit.goal.target}
              onClick={() => onAdjustProgress(1)}
              className={`h-10 flex-1 rounded-xl font-semibold shadow-none ${isDone ? "bg-aqua text-navy hover:bg-aqua/85" : "bg-navy text-background hover:bg-navy/90"}`}
            >
              <Plus aria-hidden="true" className="size-4" />
              {isDone ? "Goal reached" : habit.goal.type === "minutes" ? "Add 5 minutes" : "Add 1"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={onToggleSkip}
              className="h-10 rounded-xl px-3 text-xs font-medium text-navy shadow-none hover:bg-navy/5"
            >
              {isSkipped ? "Undo skip" : "Skip"}
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-navy">
        {label}
      </label>
      {children}
    </div>
  );
}

function getIconComponent(name: string): LucideIcon {
  return ICON_OPTIONS.find((option) => option.name === name)?.Icon ?? Droplets;
}

function formatTimeOfDay(timeOfDay: TimeOfDay): string {
  if (timeOfDay === "anytime") return "Anytime";
  return timeOfDay[0]?.toUpperCase() + timeOfDay.slice(1);
}

function formatSchedule(repeat: RepeatRule): string {
  if (repeat.type === "daily") return "Every day";
  if (repeat.type === "weekdays") {
    return DAY_OPTIONS.filter((day) => repeat.days.includes(day.value))
      .map((day) => day.label)
      .join(", ");
  }
  return `${repeat.target} ${repeat.target === 1 ? "time" : "times"} per ${repeat.type.replace("ly", "")}`;
}

function streakUnit(value: number, unit: "day" | "week" | "month" | "year"): string {
  return `${unit}${value === 1 ? "" : "s"} streak`;
}

function formatDateDisplay(dateKey: string): string {
  const [yearText = "", monthText = "", dayText = ""] = dateKey.split("-");
  return `${dayText}/${monthText}/${yearText}`;
}
