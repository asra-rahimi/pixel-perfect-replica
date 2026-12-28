import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CarPhoto, carTitle } from "@/components/car-photo";
import { commit } from "@/components/car-actions";
import { Field, Pick, Trap } from "@/components/field";
import { EmptyState, PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/hooks/use-session";
import { catalogQuery } from "@/lib/catalog-query";
import { fa, faShortDate, shortToman, toman } from "@/lib/format";
import { fieldErrors, purchaseSchema } from "@/lib/forms";
import { pageHead } from "@/lib/head";
import { CITIES } from "@/lib/labels";
import { submitPurchase } from "@/lib/requests.functions";
import { cartTotal, MAX_QTY, newId, useUserState, withCartQty } from "@/lib/store";

export const Route = createFileRoute("/cart")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  staleTime: 60_000,
  head: () => pageHead("سبد خرید", "خودروهای انتخابی، جمع قیمت و ثبت درخواست خرید."),
  component: Cart,
});

function Cart() {
  const { cars } = Route.useLoaderData();
  const { user } = useSession();
  const cart = useUserState((s) => s.cart);
  const lines = cart.flatMap((i) => {
    const car = cars.find((c) => c.slug === i.slug);
    return car ? [{ ...i, car, unit: car.price?.market ?? null }] : [];
  });
  const gone = cart.length - lines.length;
  const { total, unpriced } = cartTotal(lines);
  const send = useServerFn(submitPurchase);
  const id = useRef<string>(undefined);
  const [form, setForm] = useState({ full_name: "", phone: "", city: "", note: "", trap: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const setField = (p: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...p }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p))));
  };
  const submit = useMutation({
    mutationFn: send,
    onSuccess: (r) => {
      if (!r.ok) return void toast.error(r.error);
      id.current = undefined;
      setSent(true);
      commit((s) => ({ ...s, cart: [] }));
      window.scrollTo({ top: 0 });
    },
    onError: () => toast.error("ارتباط برقرار نشد. سبد شما سر جایش است؛ دوباره تلاش کنید."),
  });
  const setQty = (slug: string, title: string, qty: number) => {
    const before = cart.find((i) => i.slug === slug)?.qty ?? 1;
    commit((s) => withCartQty(s, slug, qty));
    if (qty <= 0)
      toast(`${title} از سبد حذف شد`, {
        action: { label: "برگردان", onClick: () => commit((s) => withCartQty(s, slug, before)) },
      });
  };

  if (sent)
    return (
      <div className="wrap flex min-h-[60vh] flex-col items-start justify-center gap-5 py-24" role="status">
        <h1 className="text-4xl font-bold sm:text-5xl">درخواست خرید ثبت شد</h1>
        <p className="max-w-lg text-lg text-silver">
          درخواست و شمارهٔ تماس شما ثبت شد. قیمت نهایی و موجودی هنگام تماس مشخص می‌شود و هنوز پرداختی انجام نشده است.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild><Link to="/cars">ادامهٔ گشت‌وگذار</Link></Button>
          {user && <Button asChild variant="outline"><Link to="/account">پیگیری در حساب من</Link></Button>}
        </div>
      </div>
    );
  return (
    <>
      <PageHead title="سبد خرید" lead="خرید خودرو آنلاین تمام نمی‌شود؛ با ثبت این فهرست، درخواست خریدتان با شمارهٔ تماس به ما می‌رسد." />
      <div className="wrap">
        {gone > 0 && (
          <p className="mb-6 flex flex-wrap items-center gap-3 text-sm text-warning">
            {fa(gone)} خودرو دیگر در فهرست ما نیست.
            <Button size="sm" variant="outline" onClick={() => commit((s) => ({ ...s, cart: s.cart.filter((i) => cars.some((c) => c.slug === i.slug)) }))}>پاک کردن از سبد</Button>
          </p>
        )}
        {!lines.length ? (
          <EmptyState title="سبد شما خالی است" text="از صفحهٔ هر خودرو می‌توانید آن را به سبد اضافه کنید. سبد با بستن مرورگر از بین نمی‌رود.">
            <Button asChild><Link to="/cars">دیدن خودروها</Link></Button>
            <Button asChild variant="outline"><Link to="/favorites">علاقه‌مندی‌ها</Link></Button>
          </EmptyState>
        ) : (
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
            <ul className="border-t" aria-label="خودروهای سبد">
              {lines.map(({ car, qty, unit }) => {
                const title = `${carTitle(car)} ${car.trim_name}`;
                return (
                  <li key={car.slug} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b py-5 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-6">
                    <CarPhoto car={car} className="aspect-3/2 rounded-lg [&_.badge-type]:text-sm" />
                    <div className="min-w-0">
                      <h2 className="font-bold sm:text-lg">
                        <Link to="/cars/$slug" params={{ slug: car.slug }} className="hover:text-primary">{carTitle(car)}</Link>
                      </h2>
                      <p className="text-sm text-silver">{car.trim_name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {unit ? `هر دستگاه ${shortToman(unit)} تومان` : "قیمت ثبت نشده؛ استعلام می‌شود"}
                        {car.price?.marketAt && unit && ` · ${faShortDate(car.price.marketAt)}`}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between gap-6 sm:col-span-1 sm:flex-col sm:items-end">
                      <p className="text-lg font-bold">{unit ? `${shortToman(unit * qty)} تومان` : "استعلام"}</p>
                      <div className="flex items-center gap-1" role="group" aria-label={`تعداد ${title}`}>
                        <Button variant="outline" size="icon-lg" aria-label="یکی کمتر" disabled={qty <= 1} onClick={() => setQty(car.slug, title, qty - 1)}><Minus /></Button>
                        <span className="min-w-9 text-center font-bold" aria-live="polite">{fa(qty)}</span>
                        <Button variant="outline" size="icon-lg" aria-label="یکی بیشتر" disabled={qty >= MAX_QTY} onClick={() => setQty(car.slug, title, qty + 1)}><Plus /></Button>
                        <Button variant="ghost" size="icon-lg" aria-label={`حذف ${title}`} onClick={() => setQty(car.slug, title, 0)}><Trash2 /></Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <form
              noValidate
              className="relative h-fit space-y-5 rounded-xl bg-card p-6 lg:sticky lg:top-24"
              onSubmit={(e) => {
                e.preventDefault();
                if (submit.isPending) return;
                id.current ??= newId();
                const parsed = purchaseSchema.safeParse({ ...form, id: id.current, items: lines.map((l) => ({ slug: l.car.slug, qty: l.qty })) });
                if (!parsed.success) return setErrors(fieldErrors(parsed.error));
                submit.mutate({ data: parsed.data });
              }}
            >
              <div>
                <p className="text-sm text-muted-foreground">جمع {fa(lines.reduce((n, l) => n + l.qty, 0))} دستگاه</p>
                <p className="mt-1 text-2xl font-extrabold">{toman(total)}</p>
                {unpriced > 0 && <p className="mt-1 text-xs text-warning">{fa(unpriced)} خودرو بدون قیمت در این جمع نیست.</p>}
              </div>
              <Field label="نام و نام خانوادگی" error={errors["full_name"]}>
                {(p) => <Input {...p} autoComplete="name" className="h-11 bg-background/40" value={form.full_name} onChange={(e) => setField({ full_name: e.target.value })} />}
              </Field>
              <Field label="شمارهٔ موبایل" error={errors["phone"]}>
                {(p) => <Input {...p} type="tel" dir="ltr" autoComplete="tel" className="h-11 bg-background/40 text-right" placeholder="۰۹۱۲۱۲۳۴۵۶۷" value={form.phone} onChange={(e) => setField({ phone: e.target.value })} />}
              </Field>
              <Field label="شهر" error={errors["city"]}>
                {(p) => <Pick {...p} value={form.city || undefined} onChange={(v) => setField({ city: v ?? "" })} options={CITIES.map((c) => [c, c])} />}
              </Field>
              <Field label="توضیح (اختیاری)">
                {(p) => <Textarea {...p} rows={3} className="bg-background/40" placeholder="رنگ، زمان تحویل یا شرایط پرداخت" value={form.note} onChange={(e) => setField({ note: e.target.value })} />}
              </Field>
              <Trap value={form.trap} onChange={(trap) => setField({ trap })} />
              <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>
                {submit.isPending ? "در حال ثبت…" : "ثبت درخواست خرید"}
              </Button>
              <p className="text-xs text-muted-foreground">پرداختی انجام نمی‌شود. شمارهٔ شما فقط برای پیگیری همین درخواست است.</p>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
