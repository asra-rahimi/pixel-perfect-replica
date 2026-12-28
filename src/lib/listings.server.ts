import type { Database } from "@/integrations/supabase/types";
import { admin } from "./requests.server";

type Row = Database["public"]["Tables"]["listings"]["Row"];
export const BUCKET = "listing-photos";

/** Photos live in a private bucket: hand out short-lived links, and only for the owner's own folder. */
export async function signPhotos(rows: Pick<Row, "id" | "owner_id" | "photos">[], perListing = 10) {
  const paths = rows.flatMap((r) =>
    r.photos
      .filter((p) => p.startsWith(`${r.owner_id}/`) && !p.includes(".."))
      .slice(0, perListing),
  );
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data } = await (await admin()).storage.from(BUCKET).createSignedUrls(paths, 6 * 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) urls.set(d.path, d.signedUrl);
  }
  return (r: Pick<Row, "photos">) =>
    r.photos.flatMap((p) => {
      const url = urls.get(p);
      return url ? [{ path: p, url }] : [];
    });
}

export const publicFields = (r: Row) => ({
  id: r.id,
  brand_id: r.brand_id,
  model: r.model,
  year: r.year,
  calendar: r.calendar,
  price: r.price,
  mileage: r.mileage,
  fuel_type: r.fuel_type,
  transmission: r.transmission,
  body_type: r.body_type,
  condition: r.condition,
  color: r.color,
  city: r.city,
  description: r.description,
  status: r.status,
  rejection_reason: r.rejection_reason,
  created_at: r.created_at,
});
