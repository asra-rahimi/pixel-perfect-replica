import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { carTitle } from "@/components/car-photo";
import { Field, Pick } from "@/components/field";
import { listingYear, mileageText } from "@/components/listing-bits";
import { PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addPrice, getAdminInbox, getIsAdmin, moderateListing, setRequestStatus } from "@/lib/admin.functions";
import { catalogQuery } from "@/lib/catalog-query";
import { getReviewQueue } from "@/lib/catalog.functions";
import { fa, faDate, jalaliToIso, parseNumber, timeAgo, toman } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { LISTING_STATUS } from "@/lib/labels";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("پنل مدیریت", "درخواست‌ها، آگهی‌ها و قیمت‌ها."),
  component: Admin,
});

interface Line { slug: string; title: string; qty: number }

function PriceForm() {
  const add = useServerFn(addPrice);
  const queryClient = useQueryClient();
  const { data } = useQuery(catalogQuery);
  const [slug, setSlug] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formKey, setFormKey] = useState(0);
  const options = useMemo(() => (data?.cars ?? []).map((c): [string, string] => [c.slug, `${carTitle(c)} ${c.trim_name}`]).sort((a, b) => a[1].localeCompare(b[1], "fa")), [data]);
  const m = useMutation({
    mutationFn: add,
    onSuccess: () => { toast.success("قیمت ثبت شد"); setSlug(undefined); setFormKey((k) => k + 1); void queryClient.invalidateQueries({ queryKey: catalogQuery.queryKey }); },
    onError: () => toast.error("ثبت نشد. مقدارها را بررسی کنید."),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const day = jalaliToIso(v("date"));
    const time = /^([01]?\d|2[0-3]):[0-5]\d$/.exec(v("time"));
    const at = day && time ? new Date(`${day}T${v("time").padStart(5, "0")}:00+03:30`) : null;
    const market = parseNumber(v("market"));
    const factory = parseNumber(v("factory"));
    const err: Record<string, string> = {};
    if (!slug) err["slug"] = "خودرو را انتخاب کنید.";
    if (!market && !factory) err["market"] = "یکی از دو قیمت لازم است.";
    if (!day) err["date"] = "مثل ۱۴۰۵/۱۰/۰۷";
    else if (!time) err["time"] = "ساعت را انتخاب کنید.";
    else if (at && at.getTime() > Date.now()) err["date"] = "تاریخ در آینده است.";
    if (v("source").length < 2) err["source"] = "نام منبع لازم است.";
    if (v("url") && !/^https?:\/\/\S+\.\S+/.test(v("url"))) err["url"] = "نشانی کامل با https بنویسید.";
    setErrors(err);
    if (Object.keys(err).length || !slug || !at) return;
    m.mutate({ data: { slug, market_price: market || null, factory_price: factory || null, model_year: parseNumber(v("year")), observed_at: at.toISOString(), source_name: v("source"), source_url: v("url") || null } });
  };
  const input = (name: string, label: string, props: React.ComponentProps<"input"> = {}) => <Field label={label} error={errors[name]}>{(p) => <Input {...p} name={name} className="h-11" {...props} />}</Field>;
  return (
    <form key={formKey} noValidate onSubmit={submit} className="grid max-w-3xl gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="خودرو" error={errors["slug"]}>{(p) => <Pick {...p} value={slug} onChange={setSlug} options={options} />}</Field></div>
      {input("market", "قیمت بازار (تومان)", { inputMode: "numeric" })}
      {input("factory", "قیمت کارخانه (تومان)", { inputMode: "numeric" })}
      {input("date", "تاریخ شمسی", { placeholder: "۱۴۰۵/۱۰/۰۷" })}
      {input("time", "ساعت (تهران)", { type: "time" })}
      {input("source", "نام منبع")}
      {input("url", "پیوند منبع (اختیاری)", { dir: "ltr" })}
      {input("year", "سال مدل (اختیاری)", { inputMode: "numeric" })}
      <div className="sm:col-span-2"><Button type="submit" size="lg" disabled={m.isPending}>{m.isPending ? "در حال ثبت…" : "ثبت قیمت"}</Button></div>
    </form>
  );
}

type Inbox = Awaited<ReturnType<typeof getAdminInbox>>;
function ModerationRow({ l, onDone }: { l: Inbox["listings"][number]; onDone: () => void }) {
  const act = useServerFn(moderateListing);
  const [reason, setReason] = useState("");
  const m = useMutation({ mutationFn: act, onSuccess: () => { toast.success("وضعیت آگهی تغییر کرد"); onDone(); }, onError: () => toast.error("انجام نشد.") });
  return (
    <li className="border-b py-6">
      <p className="flex justify-between text-sm"><span className="text-muted-foreground">{timeAgo(l.created_at)}</span><span className={l.status === "pending" ? "text-warning" : "text-silver"}>{LISTING_STATUS[l.status]}</span></p>
      <h3 className="mt-1 text-lg font-bold">{l.brand_fa} {l.model}</h3>
      <p className="text-sm text-silver">{listingYear(l)} · {mileageText(l.mileage)} · {toman(l.price)} · {l.city}</p>
      <p className="mt-2 max-w-2xl text-sm whitespace-pre-line">{l.description}</p>
      {l.photos.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto">{l.photos.map((p) => <a key={p.path} href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt="عکس آگهی" loading="lazy" className="h-24 rounded-lg" /></a>)}</div>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {l.status !== "active" && <Button size="sm" disabled={m.isPending} onClick={() => m.mutate({ data: { id: l.id, approve: true } })}>انتشار</Button>}
        {l.status !== "rejected" && <><Input value={reason} onChange={(e) => setReason(e.target.value)} aria-label="دلیل رد" placeholder="دلیل رد" className="h-9 w-56" /><Button size="sm" variant="outline" disabled={m.isPending || reason.trim().length < 3} onClick={() => m.mutate({ data: { id: l.id, approve: false, reason } })}>رد</Button></>}
      </div>
    </li>
  );
}

function Panel() {
  const load = useServerFn(getAdminInbox);
  const setStatus = useServerFn(setRequestStatus);
  const review = useServerFn(getReviewQueue);
  const queryClient = useQueryClient();
  const inbox = useQuery({ queryKey: ["me", "inbox"], queryFn: () => load() });
  const queue = useQuery({ queryKey: ["review"], queryFn: () => review() });
  const refresh = () => { void queryClient.invalidateQueries({ queryKey: ["me", "inbox"] }); void queryClient.invalidateQueries({ queryKey: ["listings"] }); };
  const status = useMutation({ mutationFn: setStatus, onSuccess: refresh, onError: () => toast.error("انجام نشد.") });
  if (inbox.isPending) return <p className="wrap text-muted-foreground">در حال دریافت…</p>;
  if (inbox.isError) return <div className="wrap"><Button variant="outline" onClick={() => void inbox.refetch()}>دریافت نشد؛ تلاش دوباره</Button></div>;
  const { requests, messages, listings } = inbox.data;
  const none = <p className="py-8 text-muted-foreground">چیزی اینجا نیست.</p>;
  return (
    <Tabs dir="rtl" defaultValue="requests" className="wrap gap-8">
      <TabsList className="no-bar h-auto w-full justify-start overflow-x-auto sm:w-fit">
        {[["requests", `خرید ${fa(requests.filter((r) => r.status === "new").length)}`], ["listings", `آگهی ${fa(listings.filter((l) => l.status === "pending").length)}`], ["messages", "پیام‌ها"], ["prices", "ثبت قیمت"], ["review", "بررسی دستی"]].map(([v, t]) => <TabsTrigger key={v} value={v ?? ""} className="px-4 py-2">{t}</TabsTrigger>)}
      </TabsList>
      <TabsContent value="requests">
        {!requests.length ? none : <ul>{requests.map((r) => (
          <li key={r.id} className="grid gap-4 border-b py-6 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <div>
              <h3 className="text-lg font-bold">{r.full_name} <span className="text-sm font-normal text-muted-foreground">{r.city}، {timeAgo(r.created_at)}</span></h3>
              <a href={`tel:${r.phone}`} dir="ltr" className="text-primary">{fa(r.phone)}</a>
              <ul className="mt-2">{(Array.isArray(r.items) ? (r.items as unknown as Line[]) : []).map((l) => <li key={l.slug}><bdi>{l.title}</bdi> × {fa(l.qty)}</li>)}</ul>
              <p className="mt-1 text-sm text-silver">{toman(r.total_toman)}{r.has_unpriced && " + استعلام"}</p>
              {r.note && <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">{r.note}</p>}
            </div>
            <Pick label="وضعیت درخواست" value={r.status} onChange={(v) => v && status.mutate({ data: { id: r.id, status: v as "new" | "contacted" | "closed" } })} options={[["new", "تازه"], ["contacted", "تماس گرفته شد"], ["closed", "بسته شد"]]} />
          </li>
        ))}</ul>}
      </TabsContent>
      <TabsContent value="listings">{!listings.length ? none : <ul>{[...listings].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending")).map((l) => <ModerationRow key={l.id} l={l} onDone={refresh} />)}</ul>}</TabsContent>
      <TabsContent value="messages">{!messages.length ? none : <ul>{messages.map((m) => <li key={m.id} className="border-b py-5"><p className="flex justify-between"><b>{m.full_name}</b><span className="text-sm text-muted-foreground">{faDate(m.created_at)}</span></p><p className="text-primary"><bdi>{m.contact}</bdi></p><p className="mt-2 whitespace-pre-line text-silver">{m.message}</p></li>)}</ul>}</TabsContent>
      <TabsContent value="prices"><PriceForm /></TabsContent>
      <TabsContent value="review">{!queue.data?.length ? none : <ul>{queue.data.map((r) => <li key={r.id} className="border-b py-5"><b>{r.name}</b><p className="mt-1 text-sm text-silver">{r.note}</p></li>)}</ul>}</TabsContent>
    </Tabs>
  );
}

function Admin() {
  const { user } = Route.useRouteContext();
  const check = useServerFn(getIsAdmin);
  const role = useQuery({ queryKey: ["me", "admin", user.id], queryFn: () => check() });
  return (
    <>
      <PageHead title="پنل مدیریت" lead={role.data === false ? "حساب شما دسترسی مدیر ندارد." : undefined} />
      {role.data && <Panel />}
    </>
  );
}
