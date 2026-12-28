import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Field, Trap } from "@/components/field";
import { listingYear, mileageText, NoPhoto } from "@/components/listing-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fa, faDate, timeAgo, toman } from "@/lib/format";
import { fieldErrors, listingMessageSchema } from "@/lib/forms";
import { pageHead } from "@/lib/head";
import { BODIES, CONDITIONS, FUELS, TRANSMISSIONS } from "@/lib/labels";
import { getListing, sendListingMessage } from "@/lib/listings.functions";
import { newId } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/listings/$id")({
  loader: async ({ params }) => {
    const l = await getListing({ data: { id: params.id } });
    if (!l) throw notFound();
    return l;
  },
  staleTime: 60_000,
  head: ({ loaderData: l }) => l ? pageHead(`${l.brand_fa} ${l.model} ${fa(l.year)}`, `${mileageText(l.mileage)}، ${l.city}، ${toman(l.price)}`) : pageHead("آگهی پیدا نشد", "این آگهی فعال نیست."),
  notFoundComponent: () => (
    <div className="wrap py-28">
      <h1 className="text-4xl font-bold">این آگهی فعال نیست</h1>
      <p className="mt-3 text-muted-foreground">حذف شده یا هنوز منتشر نشده است.</p>
      <Button asChild className="mt-6"><Link to="/listings">آگهی‌های دیگر</Link></Button>
    </div>
  ),
  component: ListingPage,
});

function MessageForm({ listingId }: { listingId: string }) {
  const send = useServerFn(sendListingMessage);
  const id = useRef<string>(undefined);
  const [form, setForm] = useState({ full_name: "", phone: "", message: "سلام، این خودرو هنوز موجود است؟", trap: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useMutation({
    mutationFn: send,
    onSuccess: (r) => { if (!r.ok) toast.error(r.error); },
    onError: () => toast.error("ارسال نشد. دوباره تلاش کنید."),
  });
  const set = (p: Partial<typeof form>) => { setForm((f) => ({ ...f, ...p })); setErrors({}); };
  if (m.data?.ok) return <p role="status" className="text-lg font-bold">پیام شما به فروشنده رسید. او با شمارهٔ شما تماس می‌گیرد.</p>;
  return (
    <form noValidate className="relative space-y-4" onSubmit={(e) => {
      e.preventDefault();
      if (m.isPending) return;
      id.current ??= newId();
      const p = listingMessageSchema.safeParse({ ...form, id: id.current, listing_id: listingId });
      if (!p.success) return setErrors(fieldErrors(p.error));
      m.mutate({ data: p.data });
    }}>
      <h2 className="text-xl font-bold">پیام به فروشنده</h2>
      <Field label="نام و نام خانوادگی" error={errors["full_name"]}>{(p) => <Input {...p} autoComplete="name" className="h-11 bg-background/40" value={form.full_name} onChange={(e) => set({ full_name: e.target.value })} />}</Field>
      <Field label="شمارهٔ موبایل" error={errors["phone"]}>{(p) => <Input {...p} type="tel" dir="ltr" autoComplete="tel" className="h-11 bg-background/40 text-right" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />}</Field>
      <Field label="پیام" error={errors["message"]}>{(p) => <Textarea {...p} rows={4} className="bg-background/40" value={form.message} onChange={(e) => set({ message: e.target.value })} />}</Field>
      <Trap value={form.trap} onChange={(trap) => set({ trap })} />
      <Button type="submit" className="w-full" disabled={m.isPending}>{m.isPending ? "در حال ارسال…" : "ارسال پیام"}</Button>
    </form>
  );
}

function ListingPage() {
  const l = Route.useLoaderData();
  const [i, setI] = useState(0);
  const title = `${l.brand_fa} ${l.model}`;
  const photo = l.photos[i];
  return (
    <div className="wrap grid gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
      <div className="min-w-0">
        <div className="aspect-3/2 overflow-hidden rounded-xl bg-muted">{photo ? <img src={photo.url} alt={title} className="size-full object-cover" /> : <NoPhoto />}</div>
        {l.photos.length > 1 && (
          <ul className="no-bar mt-3 flex gap-2 overflow-x-auto p-1">
            {l.photos.map((p, k) => (
              <li key={p.path}><button type="button" aria-label={`تصویر ${fa(k + 1)}`} aria-current={k === i} onClick={() => setI(k)} className={cn("block h-18 w-26 overflow-hidden rounded-lg opacity-60", k === i && "opacity-100 ring-2 ring-primary")}><img src={p.url} alt="" className="size-full object-cover" /></button></li>
            ))}
          </ul>
        )}
        <h1 className="mt-8 text-4xl font-bold">{title}</h1>
        <p className="mt-2 text-silver">{l.city} · {timeAgo(l.created_at)}</p>
        <dl className="mt-8 grid border-t sm:grid-cols-2 sm:gap-x-12">
          {[["سال ساخت", listingYear(l)], ["کارکرد", mileageText(l.mileage)], ["وضعیت", CONDITIONS[l.condition]], ["گیربکس", TRANSMISSIONS[l.transmission]], ["سوخت", FUELS[l.fuel_type]], ["بدنه", BODIES[l.body_type]], ["رنگ", l.color || "ثبت نشده"]].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b py-3 text-sm"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        <h2 className="mt-10 mb-3 text-xl font-bold">توضیحات فروشنده</h2>
        <p className="max-w-2xl whitespace-pre-line text-silver">{l.description}</p>
      </div>
      <aside className="h-fit space-y-7 rounded-xl bg-card p-6 lg:sticky lg:top-24">
        <div>
          <p className="text-3xl font-extrabold">{toman(l.price)}</p>
          <p className="mt-2 text-sm text-muted-foreground">{l.seller.name}{l.seller.since && `، عضو از ${faDate(l.seller.since)}`}</p>
        </div>
        <MessageForm listingId={l.id} />
      </aside>
    </div>
  );
}
