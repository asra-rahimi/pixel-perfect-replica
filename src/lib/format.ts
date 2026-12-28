import type { Calendar } from "./catalog-types";

const FA = "۰۱۲۳۴۵۶۷۸۹";
const AR = "٠١٢٣٤٥٦٧٨٩";
const TZ = "Asia/Tehran";
const grouped = new Intl.NumberFormat("fa-IR");
const day = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: TZ,
  year: "numeric",
  month: "long",
  day: "numeric",
});
const shortDay = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: TZ,
  month: "long",
  day: "numeric",
});
const clock = new Intl.DateTimeFormat("fa-IR", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export const fa = (v: string | number) => String(v).replace(/\d/g, (d) => FA[Number(d)] ?? d);

export const toLatinDigits = (v: string) =>
  v.replace(/[۰-۹]/g, (d) => String(FA.indexOf(d))).replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));

export function parseNumber(v: string): number | null {
  const s = toLatinDigits(v).replace(/[٬،,\s]/g, "");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export const num = (n: number) => grouped.format(n);
/** "۷٫۲", keeping one decimal. */
export const dec = (n: number) => n.toLocaleString("fa-IR", { maximumFractionDigits: 1 });
export const toman = (n: number) => `${grouped.format(n)} تومان`;

/** "۴٫۴۱ میلیارد" / "۹۸۰ میلیون" */
export function shortToman(n: number): string {
  if (n >= 1e9)
    return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 3 }).format(n / 1e9)} میلیارد`;
  if (n >= 1e6)
    return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(n / 1e6)} میلیون`;
  return grouped.format(n);
}

export const percent = (n: number) =>
  `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(Math.abs(n))}٪`;

export const faDate = (iso: string) => day.format(new Date(iso));
export const faShortDate = (iso: string) => shortDay.format(new Date(iso));
export const faTime = (iso: string) => clock.format(new Date(iso));
export const faDateTime = (iso: string, hasTime: boolean) =>
  hasTime ? `${faDate(iso)}، ساعت ${faTime(iso)}` : faDate(iso);

export const daysSince = (iso: string, now = Date.now()) =>
  Math.floor((now - new Date(iso).getTime()) / 86_400_000);

export const CALENDAR_LABEL: Record<Calendar, string> = {
  jalali: "شمسی",
  gregorian: "میلادی",
};

/** Production span in the calendar the record was filed under; never converted for display. */
export function yearSpan(car: {
  production_year_from: number | null;
  production_year_to: number | null;
  in_production: boolean | null;
}): string | null {
  const { production_year_from: a, production_year_to: b, in_production: on } = car;
  if (a && b) return a === b ? fa(a) : `${fa(a)} تا ${fa(b)}`;
  if (a) return on ? `${fa(a)} تاکنون` : `از ${fa(a)}`;
  if (b) return `تا ${fa(b)}`;
  return on ? "در حال تولید" : null;
}

export function timeAgo(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return "همین حالا";
  if (m < 60) return `${fa(m)} دقیقه پیش`;
  if (m < 1440) return `${fa(Math.floor(m / 60))} ساعت پیش`;
  if (m < 43_200) return `${fa(Math.floor(m / 1440))} روز پیش`;
  return faDate(iso);
}

export const isMobile = (v: string) => /^09\d{9}$/.test(toLatinDigits(v).replace(/[\s-]/g, ""));
export const normalizeMobile = (v: string) => toLatinDigits(v).replace(/[\s-]/g, "");

const jalaliParts = new Intl.DateTimeFormat("en-u-ca-persian", {
  timeZone: "UTC",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
const JALALI_LENGTH = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30];

/** "۱۴۰۵/۱۱/۰۳" to "2027-01-23", or null when that day does not exist in the Persian calendar. */
export function jalaliToIso(input: string): string | null {
  const m = /^(1[34]\d\d)[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(toLatinDigits(input).trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const length = JALALI_LENGTH[mo - 1];
  if (!length || d < 1 || d > length) return null;
  const dayOfYear = JALALI_LENGTH.slice(0, mo - 1).reduce((a, b) => a + b, 0) + d - 1;
  // Nowruz falls on 19–22 March; let the platform calendar settle the exact day.
  for (let start = 19; start <= 22; start++) {
    const date = new Date(Date.UTC(y + 621, 2, start + dayOfYear));
    const p = Object.fromEntries(jalaliParts.formatToParts(date).map((x) => [x.type, x.value]));
    if (Number.parseInt(p["year"] ?? "") === y && Number(p["month"]) === mo && Number(p["day"]) === d)
      return date.toISOString().slice(0, 10);
  }
  return null;
}
