export function getSelectedDateAfterTodayRefresh(
  selectedDate: string,
  previousToday: string,
  currentToday: string,
): string {
  return !selectedDate || selectedDate === previousToday ? currentToday : selectedDate;
}
