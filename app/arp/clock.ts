export function rates(day: number) {
  return { rate: day / 8, ot_rate: (day * 3) / 16 };
}
export function stamp(value: string) {
  const d = new Date(value);
  const tz = "Asia/Ho_Chi_Minh";
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
  return date + " " + time;
}
export function displayDate(iso: string) {
  return iso.split("-").reverse().join("/");
}
export function parseDate(s: string, month = false) {
  if (!(month ? /^\d{2}\/\d{4}$/ : /^\d{2}\/\d{2}\/\d{4}$/).test(s)) return "";
  const iso = s.split("/").reverse().join("-"),
    full = month ? iso + "-01" : iso;
  const d = new Date(full + "T00:00:00Z");
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === full
    ? iso
    : "";
}
export function clockHours(
  start: string,
  end: string,
  pause: number,
  ot: number,
) {
  const minute = (s: string) =>
    /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
      ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
      : NaN;
  const work = minute(end) - minute(start) - pause;
  if (
    !Number.isInteger(work) ||
    !Number.isInteger(pause) ||
    pause < 0 ||
    work <= 0 ||
    ot < 0 ||
    !Number.isInteger(ot) ||
    ot > work
  )
    return null;
  return { qty: (work - ot) / 60, overtime: ot / 60 };
}
export function grouped(s: string) {
  const [a, b] = s.split(".");
  return (
    a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b === undefined ? "" : "." + b)
  );
}
