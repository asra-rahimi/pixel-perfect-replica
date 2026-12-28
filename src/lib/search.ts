import type { Car } from "./catalog-types";
import { toLatinDigits } from "./format";

/** Folds Persian/Arabic letter variants, digits, spacing and case so either script matches. */
export const fold = (s: string) =>
  toLatinDigits(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u0652\u0670]/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/[ةۀ]/g, "ه")
    .replace(/[\u200c\u200f\u200e_\-/()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Jalali years are 1300–1499; anything later is Gregorian. */
export const toGregorianYear = (y: number) => (y < 1700 ? y + 621 : y);

export interface CarFilters {
  q?: string | undefined;
  origin?: string | undefined;
  brand?: string | undefined;
  fuel?: string | undefined;
  gear?: string | undefined;
  body?: string | undefined;
  pmin?: number | undefined;
  pmax?: number | undefined;
  ymin?: number | undefined;
  ymax?: number | undefined;
}

const haystacks = new WeakMap<Car, { spaced: string; tight: string }>();
function haystack(c: Car) {
  let h = haystacks.get(c);
  if (!h) {
    const spaced = fold(
      [
        c.brand_fa,
        c.brand_en,
        c.model_fa,
        c.model_en,
        c.trim_name,
        c.engine_code,
        c.engine_family,
        c.manufacturer,
        c.production_year_from,
        c.production_year_to,
        c.price?.modelYear,
      ]
        .filter(Boolean)
        .join(" "),
    );
    h = { spaced, tight: spaced.replace(/ /g, "") };
    haystacks.set(c, h);
  }
  return h;
}

export function matchesText(car: Car, q: string): boolean {
  const terms = fold(q).split(" ").filter(Boolean);
  if (!terms.length) return true;
  const h = haystack(car);
  if (terms.every((t) => h.spaced.includes(t)) || h.tight.includes(terms.join(""))) return true;
  // A bare year inside a production span ("1398") matches cars built that year.
  const [only] = terms;
  if (terms.length === 1 && only && /^(1[34]\d\d|(19|20)\d\d)$/.test(only))
    return inYears(car, Number(only), Number(only));
  return false;
}

function inYears(car: Car, min?: number, max?: number): boolean {
  if (min === undefined && max === undefined) return true;
  const a = car.production_year_from ?? car.production_year_to;
  if (a === null) return false;
  const from = toGregorianYear(a);
  const to = car.in_production
    ? 9999
    : toGregorianYear(car.production_year_to ?? car.production_year_from ?? a);
  return (
    (min === undefined || to >= toGregorianYear(min)) &&
    (max === undefined || from <= toGregorianYear(max))
  );
}

export function filterCars(cars: Car[], f: CarFilters): Car[] {
  const priced = f.pmin !== undefined || f.pmax !== undefined;
  return cars.filter((c) => {
    const p = c.price?.market ?? c.price?.factory ?? null;
    return (
      (!f.origin || c.origin === f.origin || (f.origin === "foreign" && c.origin !== "iranian")) &&
      (!f.brand || c.brand_id === f.brand) &&
      (!f.fuel || c.fuel_type === f.fuel) &&
      (!f.gear || c.transmission === f.gear) &&
      (!f.body || c.body_type === f.body) &&
      (!priced ||
        (p !== null &&
          (f.pmin === undefined || p >= f.pmin) &&
          (f.pmax === undefined || p <= f.pmax))) &&
      inYears(c, f.ymin, f.ymax) &&
      (!f.q || matchesText(c, f.q))
    );
  });
}

export type SortKey = "popular" | "newest" | "price_asc" | "price_desc" | "power";
export const SORTS: Record<SortKey, string> = {
  popular: "محبوب‌ترین",
  newest: "جدیدترین",
  price_asc: "ارزان‌ترین",
  price_desc: "گران‌ترین",
  power: "پرقدرت‌ترین",
};

export function sortCars(cars: Car[], key: SortKey): Car[] {
  const price = (c: Car) => c.price?.market ?? c.price?.factory ?? null;
  const last = (a: number | null, b: number | null, dir: 1 | -1) =>
    a === null ? (b === null ? 0 : 1) : b === null ? -1 : (a - b) * dir;
  const by: Record<SortKey, (a: Car, b: Car) => number> = {
    popular: (a, b) => b.popularity - a.popularity,
    newest: (a, b) =>
      last(
        a.production_year_from && toGregorianYear(a.production_year_from),
        b.production_year_from && toGregorianYear(b.production_year_from),
        -1,
      ),
    price_asc: (a, b) => last(price(a), price(b), 1),
    price_desc: (a, b) => last(price(a), price(b), -1),
    power: (a, b) => last(a.power_hp, b.power_hp, -1),
  };
  return [...cars].sort((a, b) => by[key](a, b) || b.popularity - a.popularity);
}

/** First trim of each model, so a grid shows models instead of near-identical trims. */
export function onePerModel(cars: Car[]): Car[] {
  const seen = new Set<string>();
  return cars.filter((c) => !seen.has(c.model_key) && seen.add(c.model_key));
}
