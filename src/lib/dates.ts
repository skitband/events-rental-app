import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);
dayjs.extend(timezone);

export const APP_TIMEZONE = "Asia/Manila";
export const DATE_FORMAT = "MMM D, YYYY";
export const DB_DATE_FORMAT = "YYYY-MM-DD";

/** Today's date in the business timezone, independent of server/browser timezone. */
export function today() {
  return dayjs().tz(APP_TIMEZONE).startOf("day");
}

/**
 * Inclusive rental day count: delivery Dec 23 → pickup Dec 25 = 3 days.
 */
export function countRentalDays(deliveryDate: string, pickupDate: string) {
  const diff = dayjs(pickupDate).diff(dayjs(deliveryDate), "day");
  return Math.max(diff + 1, 1);
}

export function formatDate(value: string | null | undefined) {
  return value ? dayjs(value).format(DATE_FORMAT) : "—";
}

/** Formats a timestamp in the business timezone, e.g. "Dec 23, 2026 2:30 PM". */
export function formatDateTime(value: string | null | undefined) {
  return value ? dayjs(value).tz(APP_TIMEZONE).format(`${DATE_FORMAT} h:mm A`) : "—";
}

export { dayjs };
