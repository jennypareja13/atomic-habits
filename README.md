# Atomic Habits

A mobile-first personal habit tracker PWA for one person.

## Product principles

- No login or backend; habit data is stored in browser localStorage.
- No reminders or notifications.
- Light appearance only; no dark mode.
- Four planned destinations: Today, This week, Streaks, and Settings.

## Brand

- Background: #F4F7F8
- Soft Aqua: #38B2AC (done/active)
- Deep Navy: #1E3A5F (text and primary actions)
- Warm Amber: #F4A261 (streak and add accents)

The visual direction uses flat, rounded cards without gradients or shadows.

## Habit behavior

Habits support daily schedules, selected weekdays, or a target number of completions per week, month, or year. Each habit can have a time of day, an optional count/minutes goal, and an optional end date.

Daily and weekday streaks count consecutive scheduled days completed. Weekly, monthly, and yearly streaks count consecutive periods in which the target was met. Skipped days do not add to a streak; missed scheduled days reset it.

## Development

This project uses Bun.

```sh
git clone https://github.com/jennypareja13/atomic-habits.git
cd atomic-habits
bun install --frozen-lockfile
bun run dev
```

Run the checks:

```sh
bun run test
bunx tsc --noEmit
bun run build
bun run lint
```
