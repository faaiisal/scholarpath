import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";
import { differenceInMilliseconds, format } from "date-fns";

export function parseDeadline(iso: string, tz: string) {
  // iso is a wall-clock instant stored as ISO with offset OR naive treated in tz
  // We store deadlines as ISO strings with explicit offset when known.
  return new Date(iso);
}

export function formatInApplicantTz(iso: string, tz = "Asia/Dhaka") {
  return formatInTimeZone(new Date(iso), tz, "yyyy-MM-dd HH:mm zzz");
}

export function formatOfficial(iso: string, tz: string) {
  return formatInTimeZone(new Date(iso), tz, "yyyy-MM-dd HH:mm zzz");
}

export function isClosed(iso: string | undefined, now = new Date()) {
  if (!iso) return false;
  return new Date(iso).getTime() < now.getTime();
}

export function countdownMs(iso: string, now = new Date()) {
  return new Date(iso).getTime() - now.getTime();
}

export function toLocalWall(iso: string, tz: string) {
  const d = toZonedTime(new Date(iso), tz);
  return format(d, "yyyy-MM-dd HH:mm");
}

export function fromWallInTz(wallIso: string, tz: string) {
  return fromZonedTime(wallIso, tz);
}