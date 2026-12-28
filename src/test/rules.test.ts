import { describe, expect, it } from "vitest";
import { jalaliToIso, parseNumber } from "@/lib/format";
import { purchaseSchema } from "@/lib/forms";
import { reminderState } from "@/lib/garage";
import { filterCars } from "@/lib/search";
import { addToCart, cartTotal, clean, decode, EMPTY, encode, MAX_QTY, merge, withCartQty } from "@/lib/store";
import seed from "../../data/seed.json";

const cars = (seed.cars as unknown as { slug: string }[]).map((c) => ({ ...c, price: null, brand_fa: "", brand_en: "" })) as never[];

describe("cart", () => {
  it("adds, caps and removes without losing other cars", () => {
    let s = addToCart(addToCart(EMPTY, "tara-v1"), "tara-v1");
    s = addToCart(s, "dena-plus");
    expect(s.cart[0]).toEqual({ slug: "tara-v1", qty: 2 });
    expect(withCartQty(s, "tara-v1", 99).cart[0]?.qty).toBe(MAX_QTY);
    expect(withCartQty(s, "tara-v1", 0).cart).toEqual([{ slug: "dena-plus", qty: 1 }]);
  });
  it("totals priced cars and counts unpriced ones instead of treating them as free", () => {
    expect(cartTotal([{ unit: 100, qty: 2 }, { unit: null, qty: 1 }, { unit: 50, qty: 1 }])).toEqual({ total: 250, unpriced: 1 });
  });
});

describe("saved data", () => {
  const s = { ...EMPTY, cart: [{ slug: "tara-v1", qty: 2 }], favorites: ["dena-plus"] };
  it("survives a save and a load", () => expect(decode(encode(s))).toEqual(s));
  it("upgrades unversioned data without dropping it", () => expect(decode(JSON.stringify(s))).toEqual(s));
  it("keeps readable entries when others are broken", () =>
    expect(clean({ cart: [null, { slug: "tara-v1", qty: 1 }, { slug: 4 }], favorites: "x" }).cart).toEqual([{ slug: "tara-v1", qty: 1 }]));
  it("joins device and account on first sign-in", () => {
    const m = merge(s, { ...EMPTY, cart: [{ slug: "tara-v1", qty: 1 }], favorites: ["shahin-g"] });
    expect(m.cart).toEqual([{ slug: "tara-v1", qty: 2 }]);
    expect(m.favorites).toEqual(["dena-plus", "shahin-g"]);
  });
});

describe("dates and numbers", () => {
  it("reads Persian dates, including leap years", () => {
    expect(jalaliToIso("۱۴۰۳/۰۱/۰۱")).toBe("2024-03-20");
    expect(jalaliToIso("1405/01/01")).toBe("2026-03-21");
    expect(jalaliToIso("1403/12/30")).toBe("2025-03-20");
    expect(jalaliToIso("1404/12/30")).toBeNull();
    expect(jalaliToIso("1404/13/01")).toBeNull();
  });
  it("reads Persian digits with separators", () => expect(parseNumber("۱٬۲۵۰٬۰۰۰")).toBe(1_250_000));
});

describe("reminders", () => {
  const car = { id: "c", title: "", year: "", plate: "", mileage: 50_000, updatedAt: "" };
  const r = { id: "r", carId: "c", title: "", dueDate: null, dueKm: null, done: false };
  it("is due by date or mileage, whichever comes first", () => {
    expect(reminderState({ ...r, dueDate: "2027-06-01", dueKm: 49_000 }, car, "2027-01-01")).toBe("overdue");
    expect(reminderState({ ...r, dueDate: "2026-12-31", dueKm: 90_000 }, car, "2027-01-01")).toBe("overdue");
    expect(reminderState({ ...r, dueDate: "2027-06-01", dueKm: 90_000 }, car, "2027-01-01")).toBe("later");
  });
});

describe("catalogue", () => {
  it("never mixes Jalali and Gregorian production years", () => {
    for (const c of seed.cars) {
      const y = c.production_year_from;
      if (y !== null) expect(c.calendar === "jalali" ? y < 1500 : y > 1900, c.slug).toBe(true);
    }
  });
  it("filters by year in either calendar with the same result", () => {
    const j = filterCars(cars, { ymin: 1403 }).length;
    expect(j).toBeGreaterThan(0);
    expect(j).toBeLessThan(cars.length);
    expect(filterCars(cars, { ymin: 2024 }).length).toBe(j);
  });
});

it("accepts Persian-digit mobile numbers in a purchase request", () => {
  const p = purchaseSchema.parse({ id: crypto.randomUUID(), full_name: "علی رضایی", phone: "۰۹۱۲ ۱۲۳ ۴۵۶۷", city: "تهران", items: [{ slug: "tara-v1", qty: 1 }] });
  expect(p.phone).toBe("09121234567");
});
