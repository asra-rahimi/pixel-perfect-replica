import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { z } from "zod";
import { carTitle } from "@/components/car-photo";
import { Pick } from "@/components/field";
import { EmptyState, PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Verification } from "@/components/verification";
import { catalogQuery } from "@/lib/catalog-query";
import type { Car } from "@/lib/catalog-types";
import { fa, num } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { fold } from "@/lib/search";

const str = z.coerce.string().optional().catch(undefined);
export const Route = createFileRoute("/engines")({
  validateSearch: z.object({ code: str, a: str, b: str }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  staleTime: 5 * 60_000,
  head: () => pageHead("موتورها و سازگاری", "هر کد موتور روی کدام خودروها ثبت شده و دو خودرو موتور یکسان دارند یا نه."),
  component: Engines,
});

const squash = (s: string) => fold(s).replace(/ /g, "");

function verdict(a: Car, b: Car): [string, string] {
  if (!a.engine_code || !b.engine_code)
    return ["نمی‌توان نظر داد", "کد موتور دست‌کم یکی از دو خودرو منبع معتبر ندارد. حدس نمی‌زنیم."];
  if (squash(a.engine_code) === squash(b.engine_code))
    return ["کد موتور یکسان است", "هر دو خودرو با یک کد موتور ثبت شده‌اند. برای جابه‌جایی کامل موتور هنوز باید دستهٔ سیم، ECU، دستهٔ موتور و گیربکس را از دفترچهٔ فنی بررسی کنید."];
  if (a.engine_family && a.engine_family === b.engine_family)
    return ["هم‌خانواده، نه یکسان", "دو نسخه از یک خانوادهٔ موتورند. بعضی قطعات می‌تواند مشترک باشد اما هر قطعه را با شمارهٔ فنی تطبیق دهید."];
  return ["موتورها متفاوت‌اند", "کد و خانوادهٔ موتور این دو خودرو یکی نیست."];
}

function Engines() {
  const { cars } = Route.useLoaderData();
  const { code, a, b } = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (p: { code?: string | undefined; a?: string | undefined; b?: string | undefined }) =>
    void navigate({ to: ".", search: (s) => ({ ...s, ...p }), replace: true, resetScroll: false });
  const groups = useMemo(() => {
    const m = new Map<string, { code: string; family: string | null; cars: Car[] }>();
    for (const c of cars) {
      if (!c.engine_code) continue;
      const k = `${squash(c.engine_code)}|${c.engine_family ?? ""}`;
      const g = m.get(k) ?? { code: c.engine_code, family: c.engine_family, cars: [] };
      g.cars.push(c);
      m.set(k, g);
    }
    return [...m.values()].sort((x, y) => y.cars.length - x.cars.length || x.code.localeCompare(y.code));
  }, [cars]);
  const q = squash(code ?? "");
  const shown = groups.filter((g) => !q || squash(`${g.code}${g.family ?? ""}`).includes(q));
  const options = useMemo(
    () => cars.map((c): [string, string] => [c.slug, `${carTitle(c)} ${c.trim_name}`]).sort((x, y) => x[1].localeCompare(y[1], "fa")),
    [cars],
  );
  const ca = cars.find((c) => c.slug === a);
  const cb = cars.find((c) => c.slug === b);
  const v = ca && cb ? verdict(ca, cb) : null;
  return (
    <>
      <PageHead title="موتورها و سازگاری" lead="فقط کدهایی اینجا هستند که منبعشان را داریم. یکی بودن کد موتور شرط لازم سازگاری است، نه تضمین جابه‌جایی بدون تغییر." />
      <div className="wrap space-y-20">
        <section aria-labelledby="check" className="grid gap-8 rounded-xl bg-card p-6 sm:p-9 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 id="check" className="text-2xl font-bold">موتور این دو خودرو یکی است؟</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Pick label="خودروی اول" all="خودروی اول" value={a} onChange={(x) => set({ a: x })} options={options} />
              <Pick label="خودروی دوم" all="خودروی دوم" value={b} onChange={(x) => set({ b: x })} options={options} />
            </div>
          </div>
          <div aria-live="polite" className="lg:border-s lg:ps-14">
            {v && ca && cb ? (
              <>
                <p className="text-2xl font-bold text-primary">{v[0]}</p>
                <p className="mt-2 text-silver">{v[1]}</p>
                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  {[ca, cb].map((c, i) => (
                    <div key={i}>
                      <dt className="text-muted-foreground">{c.model_fa} {c.trim_name}</dt>
                      <dd className="mt-1 font-semibold"><bdi className="font-latin">{c.engine_code ?? "ثبت نشده"}</bdi></dd>
                      <dd><Verification status={c.verification_status} /></dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <p className="text-muted-foreground">دو خودرو را انتخاب کنید تا کد و خانوادهٔ موتورشان را مقایسه کنیم.</p>
            )}
          </div>
        </section>
        <section aria-labelledby="codes">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h2 id="codes" className="text-2xl font-bold">فهرست کدها</h2>
            <Input type="search" aria-label="جست‌وجوی کد موتور" placeholder="مثلاً TU5P یا EF7" defaultValue={code ?? ""} key={code === undefined ? "empty" : "q"} autoFocus={false} onBlur={(e) => set({ code: e.target.value.trim() || undefined })} onKeyDown={(e) => e.key === "Enter" && set({ code: e.currentTarget.value.trim() || undefined })} className="h-11 max-w-xs" />
          </div>
          {!shown.length ? (
            <EmptyState title="این کد را نداریم" text="یا منبع معتبری برایش پیدا نکرده‌ایم یا املایش فرق دارد.">
              <Button onClick={() => set({ code: undefined })}>دیدن همهٔ کدها</Button>
            </EmptyState>
          ) : (
            <ul className="border-t">
              {shown.map((g) => {
                const cc = g.cars.find((c) => c.displacement_cc)?.displacement_cc;
                return (
                  <li key={g.code + g.family} className="grid gap-3 border-b py-5 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-8">
                    <div>
                      <h3 className="badge-type text-right text-lg" dir="ltr">{g.code}</h3>
                      <p className="text-xs text-muted-foreground">
                        {[g.family && `خانوادهٔ \u2068${g.family}\u2069`, cc && `${num(cc)} سی‌سی`, `${fa(g.cars.length)} تیپ`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                      {g.cars.map((c) => (
                        <li key={c.slug}><Link to="/cars/$slug" params={{ slug: c.slug }} className="text-silver underline-offset-4 hover:text-primary hover:underline">{carTitle(c)} {c.trim_name}</Link></li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
