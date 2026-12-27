/** The player's own calendar, as missions see it. */
export interface Calendar {
  /** Days counted from a fixed date, at the player's midnight. */
  readonly day: number;
  /** Weeks, starting on Monday. */
  readonly week: number;
  /** Hours left before the next day, rounded up. */
  readonly hoursLeft: number;
}

const DAY_MS = 86_400_000;
/** 1 January 1970 was a Thursday. */
const TO_MONDAY = 3;

export function calendarOf(date: Date): Calendar {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
  return { day, week: Math.floor((day + TO_MONDAY) / 7), hoursLeft: Math.ceil(24 - date.getHours() - date.getMinutes() / 60) };
}
