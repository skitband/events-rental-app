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

export { dayjs };
