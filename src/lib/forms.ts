import { z } from "zod";
import { isMobile, normalizeMobile } from "./format";

const name = z.string().trim().min(3, "نام و نام خانوادگی را کامل بنویسید.").max(80);
const phone = z
  .string()
  .refine(isMobile, "شمارهٔ موبایل را مثل ۰۹۱۲۱۲۳۴۵۶۷ بنویسید.")
  .transform(normalizeMobile);

export const purchaseSchema = z.object({
  id: z.uuid(),
  full_name: name,
  phone,
  city: z.string().trim().min(2, "شهر را انتخاب کنید.").max(40),
  note: z.string().trim().max(1000).default(""),
  trap: z.string().max(200).default(""),
  items: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
        qty: z.number().int().min(1).max(5),
      }),
    )
    .min(1, "سبد خالی است.")
    .max(20),
});
export const contactSchema = z.object({
  id: z.uuid(),
  full_name: name,
  contact: z.string().trim().min(5, "ایمیل یا شمارهٔ تماس را بنویسید.").max(120),
  message: z.string().trim().min(10, "پیام باید دست‌کم ۱۰ حرف باشد.").max(3000),
  trap: z.string().max(200).default(""),
});
export const listingMessageSchema = z.object({
  id: z.uuid(),
  listing_id: z.uuid(),
  full_name: name,
  phone,
  message: z.string().trim().min(10, "پیام باید دست‌کم ۱۰ حرف باشد.").max(1500),
  trap: z.string().max(200).default(""),
});
const pick = (m: string) => z.string().min(1, m).max(40);
export const listingSchema = z
  .object({
    brand_id: pick("برند را انتخاب کنید."),
    model: z.string().trim().min(1, "مدل خودرو را بنویسید.").max(80),
    calendar: z.enum(["jalali", "gregorian"]),
    year: z.number("سال ساخت را بنویسید.").int(),
    price: z
      .number("قیمت را به تومان بنویسید.")
      .int()
      .min(10_000_000, "قیمت را به تومان بنویسید.")
      .max(1e13),
    mileage: z.number("کارکرد را بنویسید.").int().min(0).max(2_000_000, "کارکرد معتبر نیست."),
    fuel_type: pick("نوع سوخت را انتخاب کنید."),
    transmission: pick("گیربکس را انتخاب کنید."),
    body_type: pick("نوع بدنه را انتخاب کنید."),
    condition: pick("وضعیت خودرو را انتخاب کنید."),
    color: z.string().trim().max(30).default(""),
    city: pick("شهر را انتخاب کنید."),
    description: z.string().trim().min(20, "توضیحات باید دست‌کم ۲۰ حرف باشد.").max(3000),
    photos: z.array(z.string().max(200)).max(10, "حداکثر ۱۰ عکس."),
  })
  .refine(
    (d) =>
      d.calendar === "jalali" ? d.year >= 1340 && d.year <= 1410 : d.year >= 1960 && d.year <= 2032,
    { path: ["year"], message: "سال ساخت با نوع تقویم هم‌خوان نیست." },
  );
export type ListingInput = z.infer<typeof listingSchema>;

export function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
