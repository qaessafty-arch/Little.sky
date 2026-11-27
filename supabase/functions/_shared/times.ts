// The 66 matching times. Keep in sync with MATCHING_TIMES in index.html.
export const MATCHING_TIMES = new Set([
  // Repeats
  "00:00", "01:01", "02:02", "03:03", "04:04", "05:05", "06:06", "07:07",
  "08:08", "09:09", "10:10", "11:11", "12:12", "13:13", "14:14", "15:15",
  "16:16", "17:17", "18:18", "19:19", "20:20", "21:21", "22:22", "23:23",
  // Mirrors
  "01:10", "02:20", "03:30", "04:40", "05:50", "10:01", "12:21", "13:31",
  "14:41", "15:51", "20:02", "21:12", "23:32",
  // Sequences
  "01:23", "02:34", "03:45", "04:56", "05:43", "10:12", "12:34", "13:45",
  "14:56", "21:09", "21:23", "23:45",
  // Pairs
  "00:11", "00:22", "00:33", "01:11", "02:22", "03:33", "04:44", "05:55",
  "10:11", "11:22", "12:33", "13:44", "14:55", "20:11", "22:33", "23:44",
  "21:22",
]);

/** Local date and HH:MM for an instant in an IANA time zone, or null if the zone is invalid. */
export function localTime(now: Date, timeZone: string): { date: string; hm: string } | null {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    return {
      date: `${get("year")}-${get("month")}-${get("day")}`,
      hm: `${get("hour")}:${get("minute")}`,
    };
  } catch {
    return null;
  }
}

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};
