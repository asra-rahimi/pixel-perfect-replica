import type { GarageCar, Reminder } from "./store";

export type ReminderState = "done" | "overdue" | "soon" | "later";
const SOON_DAYS = 14;
const SOON_KM = 1000;

/** The nearer of date and mileage decides; whichever is passed first makes it overdue. */
export function reminderState(r: Reminder, car: GarageCar | undefined, today: string): ReminderState {
  if (r.done) return "done";
  const days = r.dueDate ? Math.round((Date.parse(r.dueDate) - Date.parse(today)) / 86_400_000) : Infinity;
  const km = r.dueKm !== null && car ? r.dueKm - car.mileage : Infinity;
  if (days < 0 || km <= 0) return "overdue";
  if (days <= SOON_DAYS || km <= SOON_KM) return "soon";
  return "later";
}
