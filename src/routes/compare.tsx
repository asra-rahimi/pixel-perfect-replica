import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { z } from "zod";
import { CarPhoto, carTitle } from "@/components/car-photo";
import { commit } from "@/components/car-actions";
import { EmptyState, PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { catalogQuery } from "@/lib/catalog-query";
import type { Car } from "@/lib/catalog-types";
import { CALENDAR_LABEL, dec, faShortDate, num, shortToman, yearSpan } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { BODIES, DRIVES, FUELS, ORIGINS, TRANSMISSIONS } from "@/lib/labels";
import { filterCars, sortCars } from "@/lib/search";
import { MAX_COMPARE, useUserState } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/compare")({
  validateSearch: z.object({ cars: z.string().optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  staleTime: 5 * 60_000,
  head: () => pageHead("مقایسهٔ خودرو", "دو تا چهار خودرو را از نظر موتور، ابعاد، مصرف و قیمت کنار هم ببینید."),
  component: Compare,
});

interface Row {
  label: string;
  show: (c: Car) => ReactNode;
  /** Numeric rows mark the leader; "low" means smaller is better. */
  value?: (c: Car) => number | null;
  best?: "high" | "low";
}
const mm = (v: number | null) => (v ? `${num(v)} میلی‌متر` : null);
const ROWS: { title: string; rows: Row[] }[] = [
  {
    title: "کلیات",
    rows: [
      { label: "برند", show: (c) => c.brand_fa },
      { label: "مدل", show: (c) => c.model_fa },
      { label: "تیپ", show: (c) => c.trim_name },
      { label: "سال تولید", show: (c) => { const y = yearSpan(c); return y && `${y} (${CALENDAR_LABEL[c.calendar]})`; } },
      { label: "نوع عرضه", show: (c) => ORIGINS[c.origin] },
      { label: "بدنه", show: (c) => BODIES[c.body_type] },
    ],
  },
  {
    title: "قیمت",
    rows: [
      {
        label: "قیمت بازار",
        show: (c) => c.price?.market && (
          <>
            {shortToman(c.price.market)} تومان
            {c.price.marketAt && <span className="block text-xs font-normal text-muted-foreground">{faShortDate(c.price.marketAt)}، {c.price.marketSource}</span>}
          </>
        ),
        value: (c) => c.price?.market ?? null,
        best: "low",
      },
      { label: "قیمت کارخانه", show: (c) => c.price?.factory && `${shortToman(c.price.factory)} تومان`, value: (c) => c.price?.factory ?? null, best: "low" },
    ],
  },
  {
    title: "موتور و گیربکس",
    rows: [
      { label: "کد موتور", show: (c) => c.engine_code && <bdi className="font-latin">{c.engine_code}</bdi> },
      { label: "حجم موتور", show: (c) => c.displacement_cc && `${num(c.displacement_cc)} سی‌سی` },
      { label: "قدرت", show: (c) => c.power_hp && `${num(c.power_hp)} اسب بخار`, value: (c) => c.power_hp, best: "high" },
      { label: "گشتاور", show: (c) => c.torque_nm && `${num(c.torque_nm)} نیوتن‌متر`, value: (c) => c.torque_nm, best: "high" },
      { label: "سوخت", show: (c) => FUELS[c.fuel_type] },
      { label: "گیربکس", show: (c) => c.gearbox ?? (c.transmission && TRANSMISSIONS[c.transmission]) },
      { label: "محور محرک", show: (c) => c.drivetrain && DRIVES[c.drivetrain] },
      { label: "مصرف ترکیبی", show: (c) => c.consumption_l100 && `${dec(c.consumption_l100)} لیتر در ۱۰۰ کیلومتر`, value: (c) => c.consumption_l100, best: "low" },
    ],
  },
  {
    title: "ابعاد",
    rows: [
      { label: "طول", show: (c) => mm(c.length_mm) },
      { label: "عرض", show: (c) => mm(c.width_mm) },
      { label: "ارتفاع", show: (c) => mm(c.height_mm) },
      { label: "فاصلهٔ محوری", show: (c) => mm(c.wheelbase_mm), value: (c) => c.wheelbase_mm, best: "high" },
    ],
  },
];

function AddCar({ all, chosen, onAdd }: { all: Car[]; chosen: string[]; onAdd: (slug: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const hits = useMemo(
    () => sortCars(filterCars(all, { q }), "popular").filter((c) => !chosen.includes(c.slug)).slice(0, 30),
    [all, q, chosen],
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="lg"><Plus /> افزودن خودرو</Button>
      </DialogTrigger>
      <DialogContent dir="rtl" className="flex max-h-[84vh] flex-col gap-4 rounded-xl bg-popover sm:max-w-lg">
        <DialogTitle className="text-xl font-bold">کدام خودرو؟</DialogTitle>
        <DialogDescription className="sr-only">نام خودرو را بنویسید و انتخاب کنید.</DialogDescription>
        <Input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} aria-label="نام خودرو" placeholder="مثلاً دنا یا Elantra" className="h-11" />
        <ul className="-mx-2 flex-1 overflow-y-auto">
          {hits.map((c) => (
            <li key={c.slug}>
              <button
                type="button"
                onClick={() => { onAdd(c.slug); setOpen(false); setQ(""); }}
                className="flex min-h-12 w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-start hover:bg-accent"
              >
                <span className="min-w-0 truncate font-semibold">
                  {carTitle(c)} <span className="font-normal text-silver">{c.trim_name}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{c.price?.market ? shortToman(c.price.market) : "بدون قیمت"}</span>
              </button>
            </li>
          ))}
          {!hits.length && <li className="p-3 text-sm text-muted-foreground">خودرویی با این نام نداریم.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function Compare() {
  const { cars: all } = Route.useLoaderData();
  const { cars: shared } = Route.useSearch();
  const navigate = Route.useNavigate();
  const saved = useUserState((s) => s.compare);
  const [diff, setDiff] = useState(false);
  const fromLink = useMemo(
    () => (shared ? [...new Set(shared.split(","))].filter((s) => all.some((c) => c.slug === s)).slice(0, MAX_COMPARE) : null),
    [shared, all],
  );
  // The link leads: it makes a comparison shareable. Without one, the visitor's own picks show.
  const slugs = fromLink ?? saved;
  useEffect(() => {
    if (fromLink && fromLink.join() !== saved.join()) commit((s) => ({ ...s, compare: fromLink }));
  }, [fromLink]); // eslint-disable-line react-hooks/exhaustive-deps
  const update = (next: string[]) => {
    commit((s) => ({ ...s, compare: next }));
    void navigate({ to: ".", search: next.length ? { cars: next.join(",") } : {}, replace: true, resetScroll: false });
  };
  const cars = slugs.flatMap((s) => all.find((c) => c.slug === s) ?? []);
  const add = cars.length < MAX_COMPARE && <AddCar all={all} chosen={slugs} onAdd={(s) => update([...slugs, s])} />;

  return (
    <>
      <PageHead title="مقایسهٔ خودرو" lead="تا چهار خودرو را کنار هم بگذارید. نشانی صفحه همین مقایسه را برای دیگران باز می‌کند.">
        {cars.length > 0 && add}
      </PageHead>
      <div className="wrap">
        {!cars.length ? (
          <EmptyState title="هنوز خودرویی انتخاب نشده" text="دو خودرو را اضافه کنید یا با نمونهٔ آماده شروع کنید.">
            {add}
            <Button variant="secondary" size="lg" onClick={() => update(["tara-v1", "shahin-g"])}>تارا و شاهین</Button>
            <Button variant="secondary" size="lg" onClick={() => update(["bmw-3-320i", "c-class-c200", "audi-a4-20t"])}>سه سدان آلمانی</Button>
          </EmptyState>
        ) : (
          <>
            {cars.length === 1 && <p className="mb-6 text-warning">برای مقایسه دست‌کم یک خودروی دیگر اضافه کنید.</p>}
            <div className="relative -mx-[clamp(1rem,4vw,3.5rem)] overflow-x-auto px-[clamp(1rem,4vw,3.5rem)]" tabIndex={0} role="region" aria-label="جدول مقایسه">
              <table className="w-full table-fixed border-separate border-spacing-0 text-sm" style={{ minWidth: `${5.25 + cars.length * 8.4}rem` }}>
                <colgroup><col className="w-21 lg:w-44" />{cars.map((c) => <col key={c.slug} />)}</colgroup>
                <thead>
                  <tr>
                    <td className="sticky right-0 z-10 bg-background align-bottom">
                      {cars.length > 1 && (
                        <label className="flex cursor-pointer items-center gap-2 pb-5 text-xs text-silver">
                          <input type="checkbox" checked={diff} onChange={(e) => setDiff(e.target.checked)} className="size-4 accent-primary" />
                          فقط تفاوت‌ها
                        </label>
                      )}
                    </td>
                    {cars.map((c) => (
                      <th key={c.slug} scope="col" className="relative p-2 pb-5 text-start align-top font-normal">
                        <CarPhoto car={c} eager className="aspect-3/2 rounded-xl [&_.badge-type]:text-base" />
                        <Button variant="secondary" size="icon-sm" className="absolute top-4 left-4" aria-label={`حذف ${carTitle(c)}`} onClick={() => update(slugs.filter((s) => s !== c.slug))}><X /></Button>
                        <Link to="/cars/$slug" params={{ slug: c.slug }} className="mt-3 block text-base font-bold hover:text-primary lg:text-xl">{carTitle(c)}</Link>
                        <span className="text-silver">{c.trim_name}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                {ROWS.map((g) => {
                  const rows = g.rows.filter((r) => {
                    if (!diff || cars.length < 2) return true;
                    const shown = cars.map((c) => (r.value ? r.value(c) : r.show(c)));
                    return r.label === "کد موتور"
                      ? new Set(cars.map((c) => c.engine_code)).size > 1
                      : new Set(shown.map(String)).size > 1;
                  });
                  if (!rows.length) return null;
                  return (
                    <tbody key={g.title}>
                      <tr><th scope="rowgroup" colSpan={cars.length + 1} className="pt-8 pb-3 text-start text-lg font-bold"><span className="sticky right-0">{g.title}</span></th></tr>
                      {rows.map((r) => {
                        const vals = r.value ? cars.map(r.value).filter((v): v is number => v !== null) : [];
                        const best = vals.length > 1 && new Set(vals).size > 1 ? (r.best === "low" ? Math.min(...vals) : Math.max(...vals)) : null;
                        return (
                          <tr key={r.label}>
                            <th scope="row" className="sticky right-0 z-10 border-t bg-background py-3.5 pe-3 text-start font-normal text-muted-foreground">{r.label}</th>
                            {cars.map((c) => {
                              const v = r.show(c);
                              const win = best !== null && r.value?.(c) === best;
                              return (
                                <td key={c.slug} className={cn("border-t px-2 py-3.5 align-top font-medium", win && "font-bold text-primary", !v && "font-normal text-muted-foreground/70")}>
                                  {v || "ثبت نشده"}
                                  {win && <span className="sr-only"> (بهترین)</span>}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  );
                })}
              </table>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">عدد رنگی در هر ردیف یعنی قیمت یا مصرف کمتر، یا قدرت، گشتاور و فاصلهٔ محوری بیشتر.</p>
          </>
        )}
      </div>
    </>
  );
}
