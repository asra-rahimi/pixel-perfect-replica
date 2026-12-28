import { useSyncExternalStore } from "react";

/**
 * Everything a visitor keeps: cart, favourites, comparison, garage and reminders.
 * Saved in this browser and, once signed in, in their account (see components/account-sync).
 */
export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = "autotech.user";
export const MAX_QTY = 5;
export const MAX_COMPARE = 4;

export interface CartItem {
  slug: string;
  qty: number;
}
export interface GarageCar {
  id: string;
  title: string;
  year: string;
  plate: string;
  mileage: number;
  updatedAt: string;
}
export interface Reminder {
  id: string;
  carId: string;
  title: string;
  /** ISO date (yyyy-mm-dd) or null when only a mileage is set. */
  dueDate: string | null;
  dueKm: number | null;
  done: boolean;
}
export interface UserState {
  cart: CartItem[];
  favorites: string[];
  compare: string[];
  garage: GarageCar[];
  reminders: Reminder[];
}

export const EMPTY: UserState = {
  cart: [],
  favorites: [],
  compare: [],
  garage: [],
  reminders: [],
};

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const slugs = (v: unknown) => [
  ...new Set(list(v).filter((s): s is string => typeof s === "string" && /^[a-z0-9-]+$/.test(s))),
];
const text = (v: unknown, max = 120) => (typeof v === "string" ? v.slice(0, max) : "");
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);

/** Rebuilds a valid state from anything, keeping every entry that can be read. */
export function clean(raw: unknown): UserState {
  if (!isObj(raw)) return EMPTY;
  const cart = new Map<string, number>();
  for (const i of list(raw["cart"])) {
    if (!isObj(i) || typeof i["slug"] !== "string" || !/^[a-z0-9-]+$/.test(i["slug"])) continue;
    const qty = Math.trunc(count(i["qty"]));
    if (qty > 0) cart.set(i["slug"], Math.min(MAX_QTY, (cart.get(i["slug"]) ?? 0) + qty));
  }
  return {
    cart: [...cart].map(([slug, qty]) => ({ slug, qty })),
    favorites: slugs(raw["favorites"]),
    compare: slugs(raw["compare"]).slice(0, MAX_COMPARE),
    garage: list(raw["garage"]).flatMap((g) =>
      isObj(g) && typeof g["id"] === "string"
        ? [
            {
              id: g["id"],
              title: text(g["title"]),
              year: text(g["year"], 8),
              plate: text(g["plate"], 30),
              mileage: count(g["mileage"]),
              updatedAt: text(g["updatedAt"], 40),
            },
          ]
        : [],
    ),
    reminders: list(raw["reminders"]).flatMap((r) =>
      isObj(r) && typeof r["id"] === "string" && typeof r["carId"] === "string"
        ? [
            {
              id: r["id"],
              carId: r["carId"],
              title: text(r["title"]),
              dueDate:
                typeof r["dueDate"] === "string" && /^\d{4}-\d\d-\d\d$/.test(r["dueDate"])
                  ? r["dueDate"]
                  : null,
              dueKm: typeof r["dueKm"] === "number" ? count(r["dueKm"]) : null,
              done: r["done"] === true,
            },
          ]
        : [],
    ),
  };
}

/** One step per schema version: migrations[n] upgrades data saved by version n to n + 1. */
const migrations: Record<number, (data: unknown) => unknown> = {
  // Version 0 is unversioned data: the state object itself, without the { version, data } wrapper.
  0: (data) => data,
};

export function decode(json: string | null): UserState {
  if (!json) return EMPTY;
  const saved: unknown = JSON.parse(json);
  let version = isObj(saved) && typeof saved["version"] === "number" ? saved["version"] : 0;
  let data: unknown = isObj(saved) && version > 0 ? saved["data"] : saved;
  while (version < SCHEMA_VERSION) {
    data = migrations[version]?.(data) ?? data;
    version += 1;
  }
  return clean(data);
}
export const encode = (s: UserState) => JSON.stringify({ version: SCHEMA_VERSION, data: s });

/** Union of two states; for the same cart line the larger quantity wins. */
export function merge(a: UserState, b: UserState): UserState {
  const qty = new Map(a.cart.map((i) => [i.slug, i.qty]));
  for (const i of b.cart) qty.set(i.slug, Math.max(qty.get(i.slug) ?? 0, i.qty));
  const byId = <T extends { id: string }>(x: T[], y: T[]) => [
    ...new Map([...y, ...x].map((i) => [i.id, i])).values(),
  ];
  return clean({
    cart: [...qty].map(([slug, q]) => ({ slug, qty: q })),
    favorites: [...a.favorites, ...b.favorites],
    compare: a.compare.length ? a.compare : b.compare,
    garage: byId(a.garage, b.garage),
    reminders: byId(a.reminders, b.reminders),
  });
}

let state: UserState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    state = decode(raw);
  } catch {
    // Unreadable data is set aside, never overwritten silently.
    try {
      if (raw) localStorage.setItem(`${STORAGE_KEY}.unreadable`, raw);
    } catch {
      /* storage unavailable */
    }
  }
}

function subscribe(l: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("storage", onStorage);
  }
  listeners.add(l);
  if (!loaded) {
    load();
    l();
  }
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}
function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY) return;
  try {
    state = decode(e.newValue);
    emit();
  } catch {
    /* another tab wrote something unreadable: keep ours */
  }
}

export const getState = () => {
  load();
  return state;
};
/** Returns false when the browser refused to save (private mode, full storage). */
export function setState(next: UserState | ((s: UserState) => UserState)): boolean {
  load();
  state = typeof next === "function" ? next(state) : next;
  let saved = true;
  try {
    localStorage.setItem(STORAGE_KEY, encode(state));
  } catch {
    saved = false;
  }
  emit();
  return saved;
}

export function useUserState<T>(pick: (s: UserState) => T): T {
  return pick(
    useSyncExternalStore(
      subscribe,
      () => state,
      () => EMPTY,
    ),
  );
}
export const subscribeState = subscribe;

/* ---- pure updates ---- */
export const withCartQty = (s: UserState, slug: string, qty: number): UserState => ({
  ...s,
  cart:
    qty <= 0
      ? s.cart.filter((i) => i.slug !== slug)
      : s.cart.some((i) => i.slug === slug)
        ? s.cart.map((i) => (i.slug === slug ? { slug, qty: Math.min(MAX_QTY, qty) } : i))
        : [...s.cart, { slug, qty: Math.min(MAX_QTY, qty) }],
});
export const addToCart = (s: UserState, slug: string) =>
  withCartQty(s, slug, (s.cart.find((i) => i.slug === slug)?.qty ?? 0) + 1);
export const toggle = (l: string[], slug: string) =>
  l.includes(slug) ? l.filter((x) => x !== slug) : [...l, slug];

export interface CartLine {
  unit: number | null;
  qty: number;
}
export function cartTotal(lines: CartLine[]) {
  return lines.reduce(
    (t, l) =>
      l.unit === null
        ? { ...t, unpriced: t.unpriced + 1 }
        : { ...t, total: t.total + l.unit * l.qty },
    { total: 0, unpriced: 0 },
  );
}
export const newId = () => crypto.randomUUID();
