import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { listingMessageSchema, listingSchema } from "./forms";
import { publicFields, signPhotos } from "./listings.server";
import { admin, isRepeat } from "./requests.server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE = 12;

export const getListings = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z
      .object({
        q: z.string().max(60).optional(),
        brand: z.string().max(40).optional(),
        city: z.string().max(40).optional(),
        condition: z.string().max(40).optional(),
        max: z.number().positive().optional(),
        sort: z.string().max(20).optional(),
        page: z.number().int().min(1).max(500).default(1),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    let q = (await admin()).from("listings").select("*", { count: "exact" }).eq("status", "active");
    if (data.brand) q = q.eq("brand_id", data.brand);
    if (data.city) q = q.eq("city", data.city);
    if (data.condition) q = q.eq("condition", data.condition);
    if (data.max) q = q.lte("price", data.max);
    const words = data.q?.replace(/[%_,()\\*"]/g, " ").trim();
    if (words) q = q.ilike("model", `%${words}%`);
    q =
      data.sort === "price_asc" || data.sort === "price_desc"
        ? q.order("price", { ascending: data.sort === "price_asc" })
        : q.order("created_at", { ascending: false });
    const from = (data.page - 1) * PAGE;
    const { data: rows, count, error } = await q.order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    const sign = await signPhotos(rows, 1);
    return {
      total: count ?? 0,
      pages: Math.max(1, Math.ceil((count ?? 0) / PAGE)),
      items: rows.map((r) => ({ ...publicFields(r), photo: sign(r)[0]?.url ?? null })),
    };
  });

export const getListing = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    if (!UUID.test(data.id)) return null;
    const db = await admin();
    const { data: row, error } = await db
      .from("listings")
      .select("*, brands(name_fa,name_en)")
      .eq("id", data.id)
      .eq("status", "active")
      .maybeSingle();
    if (error) throw error;
    if (!row) return null;
    const { data: seller } = await db
      .from("profiles")
      .select("full_name,city,created_at")
      .eq("id", row.owner_id)
      .maybeSingle();
    return {
      ...publicFields(row),
      brand_fa: row.brands?.name_fa ?? "",
      brand_en: row.brands?.name_en ?? "",
      photos: (await signPhotos([row]))(row),
      seller: { name: seller?.full_name || "فروشندهٔ AutoTech", since: seller?.created_at ?? null },
    };
  });

export const sendListingMessage = createServerFn({ method: "POST" })
  .inputValidator((d) => listingMessageSchema.parse(d))
  .handler(async ({ data: { trap, ...row } }) => {
    const db = await admin();
    const { data: live } = await db
      .from("listings")
      .select("id")
      .eq("id", row.listing_id)
      .eq("status", "active")
      .maybeSingle();
    if (!live) return { ok: false as const, error: "این آگهی دیگر فعال نیست." };
    if (trap) return { ok: true as const };
    const { error } = await db.from("listing_messages").insert(row);
    if (error && !isRepeat(error))
      return { ok: false as const, error: "پیام ارسال نشد. دوباره تلاش کنید." };
    return { ok: true as const };
  });

export const getMyListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("listings")
      .select("*, listing_messages(id,full_name,phone,message,created_at)")
      .eq("owner_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    const sign = await signPhotos(data);
    return data.map((r) => ({
      ...publicFields(r),
      photos: sign(r),
      messages: [...r.listing_messages].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    }));
  });

export const saveListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.uuid().nullable(), listing: listingSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const own = `${context.userId}/`;
    if (data.listing.photos.some((p) => !p.startsWith(own) || p.includes("..")))
      return { ok: false as const, error: "یکی از عکس‌ها معتبر نیست." };
    // Any edit sends the listing back to review.
    const row = {
      ...data.listing,
      owner_id: context.userId,
      status: "pending" as const,
      rejection_reason: null,
      updated_at: new Date().toISOString(),
    };
    const { data: saved, error } = data.id
      ? await context.supabase
          .from("listings")
          .update(row)
          .eq("id", data.id)
          .eq("owner_id", context.userId)
          .select("id")
      : await context.supabase.from("listings").insert(row).select("id");
    if (error || !saved.length) {
      console.error("saveListing", error?.message);
      return { ok: false as const, error: "آگهی ذخیره نشد. دوباره تلاش کنید." };
    }
    return { ok: true as const };
  });

export const deleteListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: gone, error } = await context.supabase
      .from("listings")
      .delete()
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .select("photos");
    if (error) throw error;
    const photos = gone.flatMap((g) => g.photos);
    if (photos.length) await context.supabase.storage.from("listing-photos").remove(photos);
    return { ok: true };
  });
