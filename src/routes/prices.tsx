import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { z } from "zod";
import { carTitle } from "@/components/car-photo";
import { Pick } from "@/components/field";
import { EmptyState, PageHead } from "@/components/page-head";
import { Change, STALE_DAYS } from "@/components/price";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { catalogQuery } from "@/lib/catalog-query";
import type { Car } from "@/lib/catalog-types";
import { daysSince, fa, faDateTime, percent, shortToman } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { ORIGINS } from "@/lib/labels";
import { matchesText, sortCars } from "@/lib/search";

const str = z.string().optional().catch(undefined);

export const Route = createFileRoute("/prices")({
  validateSearch: z.object({ q: z.coerce.string().optional().catch(undefined), origin: str, sort: str }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  staleTime: 5 * 60_000,
  head: () =>
    pageHead("قیمت روز خودرو", "قیمت بازار و کارخانهٔ خودروها به تومان، با تاریخ، ساعت و نام منبع هر قیمت."),
  component: Prices,
});

const SORT: Record<string, string> = {
  brand: "بر اساس برند",
  price_asc: "ارزان‌ترین",
  price_desc: "گران‌ترین",
  change: "بیشترین تغییر",
};
const move = (c: Car) => {
  const p = c.price;
  return p?.market && p.previousMarket ? Math.abs(p.market / p.previousMarket - 1) : 0;
};

function Prices() {
  const { cars, brands } = Route.useLoaderData();
  const { q, origin, sort = "brand" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (p: { q?: string | undefined; origin?: string | undefined; sort?: string | undefined }) =>
    void navigate({ to: ".", search: (s) => ({ ...s, ...p }), replace: true, resetScroll: false });

  const priced = useMemo(() => cars.filter((c) => c.price), [cars]);
  const groups = useMemo(() => {
    const list = priced.filter((c) => (!origin || c.origin === origin) && (!q || matchesText(c, q)));
    if (sort !== "brand" && sort in SORT) {
      const sorted =
        sort === "change"
          ? [...list].sort((a, b) => move(b) - move(a))
          : sortCars(list, sort === "price_asc" ? "price_asc" : "price_desc");
      return sorted.length ? [{ id: "all", name: "همهٔ خودروها", cars: sorted }] : [];
    }
    return brands
      .map((b) => ({
        id: b.id,
        name: b.name_fa,
        cars: sortCars(list.filter((c) => c.brand_id === b.id), "price_asc"),
      }))
      .filter((g) => g.cars.length);
  }, [priced, brands, q, origin, sort]);
  const newest = priced
    .flatMap((c) => (c.price?.marketAt ? [{ at: c.price.marketAt, t: c.price.marketHasTime }] : []))
    .sort((a, b) => b.at.localeCompare(a.at))[0];

  return (
    <>
      <PageHead
        title="قیمت روز"
        lead="هر عدد همان است که منبعش گزارش کرده؛ برآورد یا میانگین‌گیری نداریم. قیمت‌های قدیمی‌تر از دو هفته با رنگ دیگر مشخص می‌شوند."
      >
        {newest && (
          <p className="text-sm text-muted-foreground">
            آخرین ثبت
            <span className="block text-base font-semibold text-foreground">{faDateTime(newest.at, newest.t)}</span>
          </p>
        )}
      </PageHead>
      <div className="wrap">
        <div className="mb-10 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
          <Input
            type="search"
            aria-label="جست‌وجو در قیمت‌ها"
            placeholder="نام خودرو، برند یا تیپ"
            defaultValue={q ?? ""}
            onChange={(e) => set({ q: e.target.value.trim() || undefined })}
            className="h-11 rounded-lg"
          />
          <Pick label="مبدأ" all="همهٔ مبدأها" value={origin} onChange={(v) => set({ origin: v })} options={Object.entries(ORIGINS)} />
          <Pick label="ترتیب" value={sort} onChange={(v) => set({ sort: v === "brand" ? undefined : v })} options={Object.entries(SORT)} />
        </div>
        {!groups.length && (
          <EmptyState title="قیمتی پیدا نشد" text="برای این عبارت قیمت ثبت‌شده‌ای نداریم. شاید خودرو در فهرست باشد اما منبع قیمت نداشته باشد.">
            <Button asChild><Link to="/cars" search={q ? { q } : {}}>جست‌وجو در خودروها</Link></Button>
          </EmptyState>
        )}
        <div className="space-y-14">
          {groups.map((g) => (
            <section key={g.id} aria-label={g.name}>
              <h2 className="mb-3 text-2xl font-bold">{g.name}</h2>
              <table className="w-full text-sm">
                <thead className="hidden text-muted-foreground md:table-header-group">
                  <tr className="border-b">
                    <th scope="col" className="py-3 text-start font-normal">خودرو</th>
                    <th scope="col" className="w-40 py-3 text-start font-normal">بازار (تومان)</th>
                    <th scope="col" className="w-28 py-3 text-start font-normal">تغییر</th>
                    <th scope="col" className="w-40 py-3 text-start font-normal">کارخانه (تومان)</th>
                    <th scope="col" className="w-60 py-3 text-start font-normal">تاریخ و منبع</th>
                  </tr>
                </thead>
                <tbody>
                  {g.cars.map((c) => {
                    const p = c.price;
                    if (!p) return null;
                    const at = p.marketAt ?? p.factoryAt;
                    const gap = p.market && p.factory ? (p.market / p.factory - 1) * 100 : null;
                    return (
                      <tr key={c.slug} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b py-4 align-top transition-colors hover:bg-card md:table-row md:py-0">
                        <th scope="row" className="min-w-0 text-start font-normal md:py-4 md:ps-2">
                          <Link to="/cars/$slug" params={{ slug: c.slug }} className="text-base font-semibold hover:text-primary">
                            {carTitle(c)}
                          </Link>
                          <span className="block text-xs text-muted-foreground">
                            {c.trim_name}{p.modelYear ? ` · مدل ${fa(p.modelYear)}` : ""}
                          </span>
                        </th>
                        <td className="text-left text-lg font-bold md:py-4 md:text-start">
                          {p.market ? shortToman(p.market) : <span className="text-sm font-normal text-muted-foreground">ثبت نشده</span>}
                        </td>
                        <td className="order-last col-start-2 text-left md:py-4 md:text-start">
                          {p.market && <Change now={p.market} before={p.previousMarket} />}
                        </td>
                        <td className="col-span-2 text-silver md:py-4">
                          <span className="text-xs text-muted-foreground md:hidden">کارخانه: </span>
                          {p.factory ? shortToman(p.factory) : "—"}
                          {gap !== null && Math.abs(gap) >= 1 && (
                            <span className="ms-2 text-xs text-muted-foreground md:ms-0 md:block">
                              بازار {percent(gap)} {gap > 0 ? "بالاتر" : "پایین‌تر"}
                            </span>
                          )}
                        </td>
                        <td className="text-xs text-muted-foreground md:py-4">
                          {at && (
                            <span className={daysSince(at) > STALE_DAYS ? "text-warning" : undefined}>
                              {faDateTime(at, p.marketAt ? p.marketHasTime : p.factoryHasTime)}
                            </span>
                          )}
                          <a href={(p.marketAt ? p.marketSourceUrl : p.factorySourceUrl) ?? undefined} target="_blank" rel="noreferrer" className="ms-2 underline underline-offset-4 hover:text-primary md:ms-0 md:block md:w-fit">
                            {p.marketAt ? p.marketSource : p.factorySource}
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
