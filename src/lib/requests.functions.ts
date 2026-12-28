import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { contactSchema, purchaseSchema } from "./forms";
import { toman } from "./format";
import { admin, emailOwner, isRepeat, optionalUserId } from "./requests.server";
import { cartTotal } from "./store";

const FAILED = { ok: false as const, error: "ثبت نشد. چند لحظه بعد دوباره تلاش کنید." };

export const submitPurchase = createServerFn({ method: "POST" })
  .inputValidator((d) => purchaseSchema.parse(d))
  .handler(async ({ data }) => {
    const { trap, items, ...person } = data;
    const db = await admin();
    const { data: cars, error } = await db
      .from("cars")
      .select("id,slug,model_fa,trim_name,brands(name_fa)")
      .in(
        "slug",
        items.map((i) => i.slug),
      );
    if (error) return FAILED;
    const { data: prices, error: priceError } = await db
      .from("car_latest_prices")
      .select("car_id,market_price,market_at,market_source")
      .in(
        "car_id",
        cars.map((c) => c.id),
      );
    if (priceError) return FAILED;
    const lines = items.flatMap((i) => {
      const c = cars.find((x) => x.slug === i.slug);
      if (!c) return [];
      const p = prices.find((x) => x.car_id === c.id);
      return [
        {
          slug: c.slug,
          title: [c.brands?.name_fa, c.model_fa, c.trim_name].filter(Boolean).join(" "),
          qty: i.qty,
          unit_price: p?.market_price ?? null,
          price_at: p?.market_at ?? null,
          price_source: p?.market_source ?? null,
        },
      ];
    });
    if (!lines.length) return { ok: false as const, error: "خودروهای سبد دیگر در فهرست نیستند." };
    const { total, unpriced } = cartTotal(lines.map((l) => ({ unit: l.unit_price, qty: l.qty })));
    const { error: saveError } = await db.from("purchase_requests").insert({
      ...person,
      user_id: await optionalUserId(),
      items: lines,
      total_toman: total,
      has_unpriced: unpriced > 0,
    });
    if (isRepeat(saveError)) return { ok: true as const };
    if (saveError) return FAILED;
    if (!trap)
      await emailOwner(
        "درخواست خرید تازه در AutoTech",
        [
          `نام: ${person.full_name}`,
          `موبایل: ${person.phone}`,
          `شهر: ${person.city}`,
          "",
          ...lines.map(
            (l) => `${l.title} × ${l.qty} — ${l.unit_price ? toman(l.unit_price) : "استعلام قیمت"}`,
          ),
          "",
          `جمع قیمت‌دارها: ${toman(total)}`,
          person.note && `توضیح: ${person.note}`,
        ]
          .filter((x) => x !== undefined)
          .join("\n"),
        `purchase-${person.id}`,
      );
    return { ok: true as const };
  });

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data: { trap, ...row } }) => {
    const { error } = await (await admin()).from("contact_messages").insert(row);
    if (isRepeat(error)) return { ok: true as const };
    if (error) return FAILED;
    if (!trap)
      await emailOwner(
        "پیام تازه از فرم تماس AutoTech",
        `نام: ${row.full_name}\nراه تماس: ${row.contact}\n\n${row.message}`,
        `contact-${row.id}`,
      );
    return { ok: true as const };
  });

export const getMyRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("purchase_requests")
      .select("id,items,total_toman,has_unpriced,status,created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return data;
  });
