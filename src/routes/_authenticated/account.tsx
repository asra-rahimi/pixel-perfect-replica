import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { signOutAndClear } from "@/components/account-sync";
import { Field, Pick } from "@/components/field";
import { PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { getIsAdmin } from "@/lib/admin.functions";
import { fa, faDate, isMobile, normalizeMobile, toman } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { CITIES } from "@/lib/labels";
import { getMyRequests } from "@/lib/requests.functions";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => pageHead("حساب من", "اطلاعات تماس و درخواست‌های خرید شما."),
  component: Account,
});

const STATUS: Record<string, string> = { new: "ثبت شد", contacted: "تماس گرفته شد", closed: "بسته شد" };
interface Line { slug: string; title: string; qty: number }
const linesOf = (v: unknown) => (Array.isArray(v) ? (v as Line[]) : []);

function Profile({ id, initial }: { id: string; initial: { full_name: string; phone: string | null; city: string | null } }) {
  const [city, setCity] = useState(initial.city ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();
  const m = useMutation({
    mutationFn: async (row: { full_name: string; phone: string | null; city: string | null }) => {
      const { error } = await supabase.from("profiles").upsert({ id, ...row });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("ذخیره شد"); void queryClient.invalidateQueries({ queryKey: ["me", "profile"] }); },
    onError: () => toast.error("ذخیره نشد. دوباره تلاش کنید."),
  });
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const full_name = String(f.get("name") ?? "").trim();
    const phone = String(f.get("phone") ?? "").trim();
    const err: Record<string, string> = {};
    if (full_name.length < 3) err["name"] = "نام خود را کامل بنویسید.";
    if (phone && !isMobile(phone)) err["phone"] = "شماره را مثل ۰۹۱۲۱۲۳۴۵۶۷ بنویسید.";
    setErrors(err);
    if (!Object.keys(err).length) m.mutate({ full_name, phone: phone ? normalizeMobile(phone) : null, city: city || null });
  };
  return (
    <form noValidate onSubmit={save} className="space-y-5">
      <Field label="نام و نام خانوادگی" error={errors["name"]}>{(p) => <Input {...p} name="name" defaultValue={initial.full_name} className="h-11" />}</Field>
      <Field label="موبایل" error={errors["phone"]}>{(p) => <Input {...p} name="phone" type="tel" dir="ltr" defaultValue={initial.phone ?? ""} className="h-11 text-right" />}</Field>
      <Field label="شهر">{(p) => <Pick {...p} value={city || undefined} onChange={(v) => setCity(v ?? "")} options={CITIES.map((c) => [c, c])} />}</Field>
      <Button type="submit" disabled={m.isPending}>{m.isPending ? "در حال ذخیره…" : "ذخیره"}</Button>
    </form>
  );
}

function Account() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const requests = useServerFn(getMyRequests);
  const isAdmin = useServerFn(getIsAdmin);
  const profile = useQuery({
    queryKey: ["me", "profile", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name,phone,city").eq("id", user.id).maybeSingle();
      if (error) throw error;
      return data ?? { full_name: "", phone: null, city: null };
    },
  });
  const mine = useQuery({ queryKey: ["me", "requests", user.id], queryFn: () => requests() });
  const role = useQuery({ queryKey: ["me", "admin", user.id], queryFn: () => isAdmin() });
  const signOut = async () => {
    if (!(await signOutAndClear())) return void toast.error("تغییرات آخر هنوز ذخیره نشده؛ اتصال را بررسی و دوباره تلاش کنید.");
    await queryClient.cancelQueries({ queryKey: ["me"] });
    queryClient.removeQueries({ queryKey: ["me"] });
    await navigate({ to: "/auth", replace: true });
  };
  return (
    <>
      <PageHead title="حساب من" lead={user.email}>
        <div className="flex flex-wrap gap-3">
          {role.data && <Button asChild><Link to="/admin">پنل مدیریت</Link></Button>}
          <Button asChild variant="outline"><Link to="/my-listings">آگهی‌های من</Link></Button>
          <Button variant="ghost" onClick={() => void signOut()}>خروج</Button>
        </div>
      </PageHead>
      <div className="wrap grid gap-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20">
        <section aria-labelledby="req">
          <h2 id="req" className="mb-4 text-2xl font-bold">درخواست‌های خرید</h2>
          {mine.isPending ? <p className="text-muted-foreground">در حال دریافت…</p> : mine.isError ? (
            <p className="text-silver">دریافت نشد. <Button variant="link" onClick={() => void mine.refetch()}>تلاش دوباره</Button></p>
          ) : !mine.data.length ? <p className="text-muted-foreground">هنوز درخواستی ثبت نکرده‌اید.</p> : (
            <ul className="border-t">
              {mine.data.map((r) => (
                <li key={r.id} className="border-b py-5">
                  <p className="flex justify-between text-sm"><span className="text-muted-foreground">{faDate(r.created_at)}</span><span className="text-primary">{STATUS[r.status]}</span></p>
                  <ul className="mt-2 font-semibold">{linesOf(r.items).map((l) => <li key={l.slug}><bdi>{l.title}</bdi> {l.qty > 1 && `× ${fa(l.qty)}`}</li>)}</ul>
                  <p className="mt-2 text-sm text-silver">{toman(r.total_toman)}{r.has_unpriced && " و خودروهای نیازمند استعلام"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="prof">
          <h2 id="prof" className="mb-4 text-2xl font-bold">اطلاعات تماس</h2>
          {profile.data ? <Profile id={user.id} initial={profile.data} /> : <p className="text-muted-foreground">{profile.isError ? "اطلاعات دریافت نشد. صفحه را تازه کنید." : "در حال دریافت…"}</p>}
        </section>
      </div>
    </>
  );
}
