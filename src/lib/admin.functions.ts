import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicFields, signPhotos } from "./listings.server";
import { priceEntrySchema, recordPrices } from "./prices.server";
import { admin } from "./requests.server";

const requireAdmin = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (data !== true) throw new Error("Forbidden");
    return next();
  });

export const getIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    return data === true;
  });

export const getAdminInbox = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const db = await admin();
    const [requests, messages, listings] = await Promise.all([
      db.from("purchase_requests").select("*").order("created_at", { ascending: false }).limit(200),
      db.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200),
      db
        .from("listings")
        .select("*, brands(name_fa)")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    const error = requests.error ?? messages.error ?? listings.error;
    if (error || !requests.data || !messages.data || !listings.data) throw error;
    const sign = await signPhotos(listings.data, 4);
    return {
      requests: requests.data,
      messages: messages.data,
      listings: listings.data.map((l) => ({
        ...publicFields(l),
        brand_fa: l.brands?.name_fa ?? "",
        photos: sign(l),
      })),
    };
  });

export const setRequestStatus = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d) =>
    z.object({ id: z.uuid(), status: z.enum(["new", "contacted", "closed"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { error } = await (
      await admin()
    )
      .from("purchase_requests")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const moderateListing = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d) =>
    z
      .object({
        id: z.uuid(),
        approve: z.boolean(),
        reason: z.string().trim().max(500).default(""),
      })
      .refine((v) => v.approve || v.reason.length >= 3, "دلیل رد را بنویسید.")
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { error } = await (
      await admin()
    )
      .from("listings")
      .update({
        status: data.approve ? "active" : "rejected",
        rejection_reason: data.approve ? null : data.reason,
      })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const addPrice = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d) => priceEntrySchema.parse(d))
  .handler(({ data }) => recordPrices([data]));
