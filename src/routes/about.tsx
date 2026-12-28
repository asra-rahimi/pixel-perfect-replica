import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Field, Trap } from "@/components/field";
import { PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { catalogQuery } from "@/lib/catalog-query";
import { fa } from "@/lib/format";
import { contactSchema, fieldErrors } from "@/lib/forms";
import { pageHead } from "@/lib/head";
import { submitContact } from "@/lib/requests.functions";
import { newId } from "@/lib/store";

export const Route = createFileRoute("/about")({
  loader: async ({ context }) => {
    const { cars } = await context.queryClient.ensureQueryData(catalogQuery);
    const sources = new Map<string, { url: string | null; n: number }>();
    for (const { price: p } of cars) {
      for (const [name, url] of [[p?.marketSource, p?.marketSourceUrl], [p?.factorySource, p?.factorySourceUrl]] as const) {
        if (!name) continue;
        const s = sources.get(name) ?? { url: url ?? null, n: 0 };
        s.n += 1;
        sources.set(name, s);
      }
    }
    return {
      total: cars.length,
      priced: cars.filter((c) => c.price).length,
      backed: cars.filter((c) => c.verification_status === "partially_verified" || c.verification_status === "verified").length,
      sources: [...sources].map(([name, s]) => ({ name, ...s })).sort((a, b) => b.n - a.n),
    };
  },
  staleTime: 5 * 60_000,
  head: () => pageHead("درباره ما و منابع", "AutoTech داده‌ها را از کجا می‌آورد، چطور تأیید می‌کند و چطور با ما تماس بگیرید."),
  component: About,
});

function Contact() {
  const send = useServerFn(submitContact);
  const id = useRef<string>(undefined);
  const blank = { full_name: "", contact: "", message: "", trap: "" };
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const m = useMutation({
    mutationFn: send,
    onSuccess: (r) => {
      if (!r.ok) return void toast.error(r.error);
      id.current = undefined;
      setForm(blank);
      setSent(true);
    },
    onError: () => toast.error("ارسال نشد. اتصال را بررسی و دوباره تلاش کنید."),
  });
  const set = (p: Partial<typeof form>) => { setForm((f) => ({ ...f, ...p })); setErrors({}); };
  if (sent)
    return (
      <div role="status" className="space-y-4">
        <p className="text-2xl font-bold">پیام شما رسید</p>
        <p className="text-silver">از راه تماسی که نوشتید پاسخ می‌دهیم.</p>
        <Button variant="outline" onClick={() => setSent(false)}>پیام دیگر</Button>
      </div>
    );
  return (
    <form
      noValidate
      className="relative space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (m.isPending) return;
        id.current ??= newId();
        const p = contactSchema.safeParse({ ...form, id: id.current });
        if (!p.success) return setErrors(fieldErrors(p.error));
        m.mutate({ data: p.data });
      }}
    >
      <Field label="نام و نام خانوادگی" error={errors["full_name"]}>{(p) => <Input {...p} autoComplete="name" className="h-11" value={form.full_name} onChange={(e) => set({ full_name: e.target.value })} />}</Field>
      <Field label="ایمیل یا موبایل" error={errors["contact"]}>{(p) => <Input {...p} className="h-11" value={form.contact} onChange={(e) => set({ contact: e.target.value })} />}</Field>
      <Field label="پیام" error={errors["message"]}>{(p) => <Textarea {...p} rows={6} value={form.message} onChange={(e) => set({ message: e.target.value })} />}</Field>
      <Trap value={form.trap} onChange={(trap) => set({ trap })} />
      <Button type="submit" size="lg" disabled={m.isPending}>{m.isPending ? "در حال ارسال…" : "ارسال پیام"}</Button>
    </form>
  );
}

function About() {
  const d = Route.useLoaderData();
  return (
    <>
      <PageHead title="خودرو را با منبعش نشان می‌دهیم" lead="AutoTech مرجع مشخصات و قیمت خودروهای بازار ایران است. هر جا دادهٔ مطمئن نداریم، همان را می‌نویسیم." />
      <div className="wrap">
        <p className="max-w-3xl text-xl leading-loose text-silver">
          از {fa(d.total)} تیپ ثبت‌شده، مشخصات {fa(d.backed)} تیپ با منبعی نام‌برده تطبیق دارد و {fa(d.priced)} تیپ قیمت دارد. هیچ قیمت، کد موتور یا عدد فنی‌ای برآورد نشده است. اطلاعات هنوز با سند رسمی همهٔ سازندگان تطبیق داده نشده و وضعیت هر خودرو در صفحهٔ خودش نوشته شده است.
        </p>
        <section aria-labelledby="sources" className="mt-20 grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
          <h2 id="sources" className="text-3xl font-bold">منابع</h2>
          <div>
            <h3 className="mb-3 font-bold">قیمت</h3>
            <ul className="mb-10 grid gap-x-10 sm:grid-cols-2">
              {d.sources.map((s) => (
                <li key={s.name} className="flex justify-between border-b py-2.5 text-sm">
                  {s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="text-silver underline-offset-4 hover:text-primary hover:underline">{s.name}</a> : s.name}
                  <span className="text-muted-foreground">{fa(s.n)} قیمت</span>
                </li>
              ))}
            </ul>
            <h3 className="mb-3 font-bold">مشخصات فنی و عکس</h3>
            <p className="text-silver">
              مشخصات از <a className="text-primary underline underline-offset-4" href="https://en.wikipedia.org" target="_blank" rel="noreferrer">ویکی‌پدیا</a> و رسانه‌های خودرویی مانند باما، پدال، همراه‌مکانیک و خودرولوژیست آمده و پیوند هر منبع در صفحهٔ همان خودرو است. عکس‌ها از <a className="text-primary underline underline-offset-4" href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">ویکی‌انبار</a> با نام عکاس و مجوزشان نمایش داده می‌شوند.
            </p>
          </div>
        </section>
        <section id="contact" aria-labelledby="contact-h" className="mt-20 grid gap-10 border-t pt-14 lg:grid-cols-[17rem_minmax(0,34rem)] lg:gap-16">
          <div>
            <h2 id="contact-h" className="text-3xl font-bold">تماس</h2>
            <p className="mt-3 text-sm text-muted-foreground">عدد نادرستی دیدید یا منبع بهتری دارید؟ همین‌جا بنویسید.</p>
          </div>
          <Contact />
        </section>
      </div>
    </>
  );
}
