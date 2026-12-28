import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Field, Pick } from "@/components/field";
import { useBrandNames } from "@/components/listing-bits";
import { PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { fa, num, parseNumber, shortToman } from "@/lib/format";
import { fieldErrors, listingSchema } from "@/lib/forms";
import { pageHead } from "@/lib/head";
import { BODIES, CITIES, CONDITIONS, FUELS, TRANSMISSIONS } from "@/lib/labels";
import { getMyListings, saveListing } from "@/lib/listings.functions";
import { newId } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/sell")({
  validateSearch: z.object({ id: z.string().optional().catch(undefined) }),
  head: () => pageHead("ثبت آگهی خودرو", "ثبت آگهی رایگان فروش خودرو."),
  component: Sell,
});

interface Photo { path: string; url: string }
const EMPTY_FORM = { brand_id: "", model: "", calendar: "jalali", year: "", price: "", mileage: "", fuel_type: "", transmission: "", body_type: "", condition: "", color: "", city: "", description: "" };
type Form = typeof EMPTY_FORM;
const MAX_PHOTOS = 10;

/** Scales a phone photo down before upload; also drops its location data. */
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/jpeg", 0.84));
}

function Editor({ id, initial, initialPhotos }: { id: string | null; initial: Form; initialPhotos: Photo[] }) {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const save = useServerFn(saveListing);
  const { brands } = useBrandNames();
  const [form, setForm] = useState(initial);
  const [photos, setPhotos] = useState(initialPhotos);
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (p: Partial<Form>) => { setForm((f) => ({ ...f, ...p })); setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p)))); };
  const m = useMutation({
    mutationFn: save,
    onSuccess: (r) => {
      if (!r.ok) return void toast.error(r.error);
      const gone = initialPhotos.filter((p) => !photos.includes(p)).map((p) => p.path);
      if (gone.length) void supabase.storage.from("listing-photos").remove(gone);
      toast.success("آگهی برای بررسی فرستاده شد");
      void queryClient.invalidateQueries({ queryKey: ["me", "listings"] });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
      void navigate({ to: "/my-listings" });
    },
    onError: () => toast.error("ذخیره نشد. اطلاعات فرم سر جایش است؛ دوباره تلاش کنید."),
  });
  const upload = async (files: File[]) => {
    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) toast.error(`حداکثر ${fa(MAX_PHOTOS)} عکس می‌توانید بگذارید.`);
    const batch = files.slice(0, room);
    setUploading((n) => n + batch.length);
    for (const file of batch) {
      try {
        const blob = await shrink(file);
        const path = `${user.id}/${newId()}.jpg`;
        const { error } = await supabase.storage.from("listing-photos").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        setPhotos((p) => [...p, { path, url: URL.createObjectURL(blob) }]);
      } catch {
        toast.error(`«${file.name}» بارگذاری نشد. عکس JPG یا PNG انتخاب کنید.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (m.isPending || uploading) return;
    const n = (v: string) => parseNumber(v) ?? Number.NaN;
    const p = listingSchema.safeParse({ ...form, year: n(form.year), price: n(form.price), mileage: n(form.mileage), photos: photos.map((x) => x.path) });
    if (!p.success) {
      setErrors(fieldErrors(p.error));
      toast.error("چند مورد نیاز به اصلاح دارد.");
      return;
    }
    m.mutate({ data: { id, listing: p.data } });
  };
  const text = (key: keyof Form, label: string, extra: { hint?: string; placeholder?: string; numeric?: boolean } = {}) => (
    <Field label={label} error={errors[key]} {...(extra.hint && { hint: extra.hint })}>
      {(p) => <Input {...p} className="h-11" value={form[key]} placeholder={extra.placeholder} inputMode={extra.numeric ? "numeric" : undefined} onChange={(e) => set({ [key]: e.target.value })} />}
    </Field>
  );
  const pick = (key: keyof Form, label: string, options: [string, string][]) => (
    <Field label={label} error={errors[key]}>{(p) => <Pick {...p} value={form[key] || undefined} onChange={(v) => set({ [key]: v ?? "" })} options={options} />}</Field>
  );
  const price = parseNumber(form.price);
  return (
    <form noValidate onSubmit={submit} className="wrap">
      <div className="max-w-4xl space-y-14">
      <fieldset className="space-y-5">
        <legend className="mb-5 text-2xl font-bold">خودرو</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          {pick("brand_id", "برند", brands.map((b) => [b.id, b.name_fa]))}
          {text("model", "مدل و تیپ", { placeholder: "مثلاً ۲۰۷ پانوراما" })}
          {pick("calendar", "نوع سال", [["jalali", "شمسی"], ["gregorian", "میلادی"]])}
          {text("year", "سال ساخت", { numeric: true, placeholder: form.calendar === "jalali" ? "۱۴۰۲" : "۲۰۲۳" })}
          {pick("condition", "وضعیت", Object.entries(CONDITIONS))}
          {text("mileage", "کارکرد (کیلومتر)", { numeric: true, placeholder: "۴۵٬۰۰۰" })}
          {pick("body_type", "نوع بدنه", Object.entries(BODIES))}
          {pick("fuel_type", "سوخت", Object.entries(FUELS))}
          {pick("transmission", "گیربکس", Object.entries(TRANSMISSIONS))}
          {text("color", "رنگ (اختیاری)")}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-2xl font-bold">عکس‌ها</legend>
        <p className="mb-5 text-sm text-muted-foreground">تا ۱۰ عکس. اولین عکس روی آگهی نمایش داده می‌شود. پلاک و چهره را پیش از ارسال بپوشانید.</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.path} className="relative aspect-3/2 overflow-hidden rounded-lg bg-muted">
              <img src={p.url} alt={`عکس ${fa(i + 1)}`} className="size-full object-cover" />
              <Button type="button" variant="secondary" size="icon-sm" className="absolute top-2 left-2" aria-label={`حذف عکس ${fa(i + 1)}`} onClick={() => setPhotos((l) => l.filter((x) => x !== p))}><X /></Button>
            </li>
          ))}
          {photos.length < MAX_PHOTOS && (
            <li>
              <label className="flex aspect-3/2 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-silver focus-within:ring-3 focus-within:ring-ring hover:border-primary hover:text-primary">
                <ImagePlus className="size-6" />
                {uploading ? `${fa(uploading)} عکس در راه…` : "افزودن عکس"}
                <input type="file" accept="image/*" multiple className="sr-only" disabled={uploading > 0} onChange={(e) => { void upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
              </label>
            </li>
          )}
        </ul>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="mb-5 text-2xl font-bold">قیمت و توضیح</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          {text("price", "قیمت (تومان)", { numeric: true, placeholder: num(1_250_000_000), hint: price ? `${shortToman(price)} تومان` : "به تومان بنویسید، نه میلیون" })}
          {pick("city", "شهر", CITIES.map((c) => [c, c]))}
        </div>
        <Field label="توضیحات" error={errors["description"]}>{(p) => <Textarea {...p} rows={6} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="وضعیت بدنه و موتور، بیمه، تعداد مالک و هر چیزی که خریدار باید بداند" />}</Field>
      </fieldset>
      <div className="flex gap-3">
        <Button type="submit" size="lg" disabled={m.isPending || uploading > 0}>{m.isPending ? "در حال ارسال…" : uploading ? "صبر کنید تا عکس‌ها برسند" : "ارسال برای بررسی"}</Button>
        <Button asChild variant="ghost" size="lg"><Link to="/my-listings">انصراف</Link></Button>
      </div>
      </div>
    </form>
  );
}

function Sell() {
  const { user } = Route.useRouteContext();
  const { id } = Route.useSearch();
  const load = useServerFn(getMyListings);
  const q = useQuery({ queryKey: ["me", "listings", user.id], queryFn: () => load(), enabled: Boolean(id), refetchOnWindowFocus: false });
  const l = id ? q.data?.find((x) => x.id === id) : undefined;
  return (
    <>
      <PageHead title={id ? "ویرایش آگهی" : "ثبت آگهی"} lead="آگهی پس از بررسی مدیر منتشر می‌شود. پیام خریداران در «آگهی‌های من» می‌آید." />
      {!id ? <Editor key="new" id={null} initial={EMPTY_FORM} initialPhotos={[]} /> : l ? (
        <Editor key={id} id={id} initial={{ ...EMPTY_FORM, ...Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, String(l[k as keyof Form])])), price: num(l.price), mileage: num(l.mileage), year: fa(l.year) }} initialPhotos={l.photos} />
      ) : (
        <p className="wrap text-muted-foreground">{q.isPending ? "در حال دریافت…" : "این آگهی در حساب شما نیست."}</p>
      )}
    </>
  );
}
