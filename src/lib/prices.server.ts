import { z } from "zod";
import { admin } from "./requests.server";

export const priceEntrySchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
    market_price: z.number().int().positive().max(1e13).nullable().default(null),
    factory_price: z.number().int().positive().max(1e13).nullable().default(null),
    model_year: z.number().int().min(1300).max(2100).nullable().default(null),
    observed_at: z.iso.datetime({ offset: true }),
    source_name: z.string().trim().min(2).max(80),
    source_url: z
      .url({ protocol: /^https?$/ })
      .max(500)
      .nullable()
      .default(null),
  })
  .refine((p) => p.market_price !== null || p.factory_price !== null, "price required")
  .refine((p) => new Date(p.observed_at).getTime() <= Date.now() + 3_600_000, "future date");
export type PriceEntry = z.infer<typeof priceEntrySchema>;

/** The one way prices enter the site, whether typed by an admin or pushed by a connected service. */
export async function recordPrices(entries: PriceEntry[]) {
  const db = await admin();
  const { data: cars, error } = await db
    .from("cars")
    .select("id,slug")
    .in("slug", [...new Set(entries.map((e) => e.slug))]);
  if (error) throw error;
  const ids = new Map(cars.map((c) => [c.slug, c.id]));
  const rows = entries.flatMap(({ slug, ...e }) => {
    const car_id = ids.get(slug);
    return car_id ? [{ ...e, car_id, has_time: true, currency: "IRT" }] : [];
  });
  if (rows.length) {
    const { error: saveError } = await db
      .from("car_prices")
      .upsert(rows, { onConflict: "car_id,observed_at,source_name" });
    if (saveError) throw saveError;
  }
  return {
    saved: rows.length,
    unknown: [...new Set(entries.map((e) => e.slug))].filter((s) => !ids.has(s)),
  };
}
