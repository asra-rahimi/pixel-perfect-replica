import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Brand, Car, CarDetail, CarImage, Catalog, PricePoint } from "./catalog-types";

/** Reads as an anonymous visitor, so row-level security still applies. */
export function publicDb() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const COLUMNS =
  "id,slug,brand_id,model_key,model_fa,model_en,trim_name,manufacturer,owner_group,origin,calendar,production_year_from,production_year_to,in_production,body_type,fuel_type,transmission,gearbox,drivetrain,engine_code,engine_family,displacement_cc,power_hp,torque_nm,aspiration,consumption_l100,length_mm,width_mm,height_mm,wheelbase_mm,verification_status,confidence,popularity,images" as const;

type LatestRow = Database["public"]["Views"]["car_latest_prices"]["Row"];

function toPrice(p: LatestRow | undefined): Car["price"] {
  if (!p) return null;
  return {
    market: p.market_price,
    marketAt: p.market_at,
    marketHasTime: p.market_has_time ?? false,
    marketSource: p.market_source,
    marketSourceUrl: p.market_source_url,
    previousMarket: p.previous_market_price,
    previousMarketAt: p.previous_market_at,
    factory: p.factory_price,
    factoryAt: p.factory_at,
    factoryHasTime: p.factory_has_time ?? false,
    factorySource: p.factory_source,
    factorySourceUrl: p.factory_source_url,
    modelYear: p.model_year,
  };
}

const asImages = (v: unknown) => (Array.isArray(v) ? (v as CarImage[]) : []);

async function all<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + 999);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

/** When PY_API_URL is set, the catalogue comes from the Python backend in backend/. */
async function fromPython<T>(path: string): Promise<T | null> {
  const res = await fetch(`${process.env["PY_API_URL"]}${path}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Python API answered ${res.status}`);
  return (await res.json()) as T;
}

export async function loadCatalog(): Promise<Catalog> {
  if (process.env["PY_API_URL"]) return (await fromPython<Catalog>("/api/catalog"))!;
  const db = publicDb();
  const [brands, cars, prices] = await Promise.all([
    db.from("brands").select("*").order("sort_order"),
    all((a, b) => db.from("cars").select(COLUMNS).order("slug").range(a, b)),
    all((a, b) => db.from("car_latest_prices").select("*").order("car_id").range(a, b)),
  ]);
  if (brands.error) throw brands.error;
  const brandRows: Brand[] = brands.data;
  const names = new Map(brandRows.map((b) => [b.id, b]));
  const latest = new Map(prices.map((p) => [p.car_id, p]));
  return {
    brands: brandRows,
    cars: cars.map(({ images, ...c }) => ({
      ...c,
      brand_fa: names.get(c.brand_id)?.name_fa ?? c.brand_id,
      brand_en: names.get(c.brand_id)?.name_en ?? c.brand_id,
      image: asImages(images)[0] ?? null,
      price: toPrice(latest.get(c.id)),
    })),
  };
}

export async function loadCar(
  slug: string,
): Promise<{
  car: CarDetail;
  brand: Brand;
  prices: PricePoint[];
  siblings: Car[];
  similar: Car[];
} | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  if (process.env["PY_API_URL"]) return fromPython(`/api/cars/${slug}`);
  const db = publicDb();
  const { data: row, error } = await db.from("cars").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!row) return null;
  const [catalog, history] = await Promise.all([
    loadCatalog(),
    db
      .from("car_prices")
      .select(
        "id,market_price,factory_price,model_year,observed_at,has_time,source_name,source_url",
      )
      .eq("car_id", row.id)
      .order("observed_at", { ascending: false })
      .limit(180),
  ]);
  if (history.error) throw history.error;
  const base = catalog.cars.find((c) => c.slug === slug);
  const brand = catalog.brands.find((b) => b.id === row.brand_id);
  if (!base || !brand) return null;
  const price = base.price?.market ?? null;
  const seen = new Set([row.model_key]);
  const similar = catalog.cars
    .filter((c) => c.model_key !== row.model_key)
    .map((c) => {
      const p = c.price?.market ?? null;
      const near = price && p ? Math.max(0, 3 - (Math.abs(p - price) / price) * 6) : 0;
      return {
        c,
        score:
          (c.body_type === row.body_type ? 3 : 0) +
          (c.origin === row.origin ? 2 : 0) +
          (c.brand_id === row.brand_id ? 1 : 0) +
          near +
          c.popularity / 100,
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c)
    .filter((c) => !seen.has(c.model_key) && seen.add(c.model_key))
    .slice(0, 4);
  return {
    car: {
      ...base,
      model_year: row.model_year,
      import_year: row.import_year,
      features: row.features,
      summary: row.summary,
      images: asImages(row.images),
      source_name: row.source_name,
      source_url: row.source_url,
    },
    brand,
    prices: [...history.data].reverse(),
    siblings: catalog.cars.filter((c) => c.model_key === row.model_key),
    similar,
  };
}
