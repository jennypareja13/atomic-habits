# Little Habit Garden

Mobile-first habit tracker PWA for one person. No login, no backend, all data in localStorage (keep storage in one module so it can be swapped later). No reminders or notifications. No dark mode.
Palette only: background #F4F7F8, Soft Aqua #38B2AC (done/active), Deep Navy #1E3A5F (text, primary button), Warm Amber #F4A261 (streak flame, add button). Flat, rounded cards, no gradients or shadows.
Habit fields: name, icon, color (aqua/navy/amber), repeat (daily, specific weekdays Mon-Sun toggles, X times per week, X times per month, X times per year), time of day (anytime/morning/afternoon/evening), goal (none, count, or minutes), end date (optional).
Streak rules: daily or specific-weekday habits count consecutive scheduled days completed; weekly/monthly/yearly habits count consecutive periods where the target was met. "Skipped" days keep the streak alive but don't add to it. A missed scheduled day resets it. Track current and best streak.
A habit only shows on days it is scheduled.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6b9c965c-7d02-4d45-9317-13f06d142fa9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
