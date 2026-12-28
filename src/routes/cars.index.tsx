import { createFileRoute, Link } from "@tanstack/react-router";
import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { z } from "zod";
import { CarCard, CardSkeletons } from "@/components/car-card";
import { CarPhoto, carTitle } from "@/components/car-photo";
import { CompareButton, FavoriteButton } from "@/components/car-actions";
import { Field, Pick } from "@/components/field";
import { EmptyState, PageHead } from "@/components/page-head";
import { CardPrice } from "@/components/price";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { catalogQuery } from "@/lib/catalog-query";
import type { Brand, Car } from "@/lib/catalog-types";
import { fa, num, parseNumber, shortToman, yearSpan } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { BODIES, FUELS, ORIGINS, TRANSMISSIONS } from "@/lib/labels";
import { filterCars, sortCars, SORTS, type CarFilters, type SortKey } from "@/lib/search";
import { cn } from "@/lib/utils";

const str = z.string().optional().catch(undefined);
const int = z.number().optional().catch(undefined);
const schema = z.object({
  q: z.coerce.string().optional().catch(undefined),
  origin: str,
  brand: str,
  fuel: str,
  gear: str,
  body: str,
  pmin: int,
  pmax: int,
  ymin: int,
  ymax: int,
  sort: str,
  view: str,
  page: int,
});
type Search = z.infer<typeof schema>;
const PAGE = 18;

export const Route = createFileRoute("/cars/")({
  validateSearch: schema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  staleTime: 5 * 60_000,
  head: () =>
    pageHead(
      "خودروها",
      "جست‌وجو و فیلتر خودروهای بازار ایران بر اساس برند، قیمت، سال، سوخت، گیربکس و بدنه.",
    ),
  pendingComponent: () => (
    <div className="wrap pt-20">
      <CardSkeletons count={9} />
    </div>
  ),
  component: Cars,
});

const ORIGIN_OPTIONS: [string, string][] = [
  ...Object.entries(ORIGINS),
  ["foreign", "مونتاژی و وارداتی"],
];
const pairs = (o: Record<string, string>) => Object.entries(o);

/** Number box that commits on blur or Enter, so typing never reloads the list mid-number. */
function NumberBox({
  value,
  onCommit,
  scale = 1,
  group = true,
  ...rest
}: {
  value: number | undefined;
  onCommit: (v: number | undefined) => void;
  scale?: number;
  group?: boolean;
  placeholder?: string;
  "aria-label": string;
}) {
  const show = (v: number | undefined) =>
    v === undefined ? "" : group ? num(v / scale) : fa(v / scale);
  const [text, setText] = useState(show(value));
  useEffect(() => setText(show(value)), [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit = () => {
    const n = parseNumber(text);
    const next = n === null || n <= 0 ? undefined : n * scale;
    setText(show(next));
    if (next !== value) onCommit(next);
  };
  return (
    <Input
      inputMode="numeric"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), commit())}
      className="h-11 rounded-lg bg-background/40"
      {...rest}
    />
  );
}

function Filters({
  f,
  brands,
  set,
}: {
  f: Search;
  brands: Brand[];
  set: (p: Partial<Search>) => void;
}) {
  const [q, setQ] = useState(f.q ?? "");
  useEffect(() => setQ(f.q ?? ""), [f.q]);
  useEffect(() => {
    const t = setTimeout(() => {
      const next = q.trim() || undefined;
      if (next !== f.q) set({ q: next });
    }, 300);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-5">
      <Field label="جست‌وجو">
        {(p) => (
          <Input
            {...p}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="شاهین، Camry، M15TC، ۱۴۰۲"
            className="h-11 rounded-lg bg-background/40"
          />
        )}
      </Field>
      <Field label="مبدأ">
        {(p) => (
          <Pick {...p} all="همه" value={f.origin} onChange={(origin) => set({ origin })} options={ORIGIN_OPTIONS} />
        )}
      </Field>
      <Field label="برند">
        {(p) => (
          <Pick
            {...p}
            all="همهٔ برندها"
            value={f.brand}
            onChange={(brand) => set({ brand })}
            options={brands.map((b) => [b.id, b.name_fa])}
          />
        )}
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm text-silver">قیمت (میلیون تومان)</legend>
        <div className="grid grid-cols-2 gap-2">
          <NumberBox aria-label="حداقل قیمت به میلیون تومان" placeholder="از" scale={1e6} value={f.pmin} onCommit={(pmin) => set({ pmin })} />
          <NumberBox aria-label="حداکثر قیمت به میلیون تومان" placeholder="تا" scale={1e6} value={f.pmax} onCommit={(pmax) => set({ pmax })} />
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm text-silver">سال تولید</legend>
        <div className="grid grid-cols-2 gap-2">
          <NumberBox aria-label="از سال" placeholder="از" group={false} value={f.ymin} onCommit={(ymin) => set({ ymin })} />
          <NumberBox aria-label="تا سال" placeholder="تا" group={false} value={f.ymax} onCommit={(ymax) => set({ ymax })} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">شمسی یا میلادی، هر دو پذیرفته است.</p>
      </fieldset>
      <Field label="گیربکس">
        {(p) => <Pick {...p} all="همه" value={f.gear} onChange={(gear) => set({ gear })} options={pairs(TRANSMISSIONS)} />}
      </Field>
      <Field label="سوخت">
        {(p) => <Pick {...p} all="همه" value={f.fuel} onChange={(fuel) => set({ fuel })} options={pairs(FUELS)} />}
      </Field>
      <Field label="بدنه">
        {(p) => <Pick {...p} all="همه" value={f.body} onChange={(body) => set({ body })} options={pairs(BODIES)} />}
      </Field>
    </div>
  );
}

function CarRow({ car }: { car: Car }) {
  const title = carTitle(car);
  return (
    <li className="group relative grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-4 border-b py-4 sm:grid-cols-[10rem_minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:gap-6">
      <CarPhoto car={car} className="aspect-3/2 rounded-lg [&_.badge-type]:text-sm" />
      <div className="min-w-0">
        <h3 className="truncate text-lg font-bold group-hover:text-primary">
          <Link to="/cars/$slug" params={{ slug: car.slug }} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        <p className="truncate text-sm text-silver">{car.trim_name}</p>
        <p className="text-xs text-muted-foreground">{yearSpan(car) ?? "سال تولید ثبت نشده"}</p>
      </div>
      <div className="col-start-2 sm:col-start-auto">
        <CardPrice car={car} />
      </div>
      <div className="relative z-10 col-start-2 -ms-3 flex sm:col-start-auto sm:ms-0">
        <FavoriteButton slug={car.slug} title={title} />
        <CompareButton slug={car.slug} title={title} />
      </div>
    </li>
  );
}

function Cars() {
  const { cars, brands } = Route.useLoaderData();
  const f = Route.useSearch();
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(false);
  const sort = (f.sort && f.sort in SORTS ? f.sort : "popular") as SortKey;
  const found = useMemo(() => sortCars(filterCars(cars, f as CarFilters), sort), [cars, f, sort]);
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const page = Math.min(pages, Math.max(1, Math.trunc(f.page ?? 1)));
  const shown = found.slice(0, page * PAGE);

  const set = (p: Partial<Search>) =>
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, page: undefined, ...p }),
      replace: true,
      resetScroll: false,
    });

  const chips: [keyof Search, ReactNode][] = [];
  if (f.q) chips.push(["q", `«${f.q}»`]);
  if (f.origin) chips.push(["origin", ORIGIN_OPTIONS.find(([k]) => k === f.origin)?.[1] ?? f.origin]);
  if (f.brand) chips.push(["brand", brands.find((b) => b.id === f.brand)?.name_fa ?? f.brand]);
  if (f.pmin) chips.push(["pmin", `از ${shortToman(f.pmin)}`]);
  if (f.pmax) chips.push(["pmax", `تا ${shortToman(f.pmax)}`]);
  if (f.ymin) chips.push(["ymin", `از سال ${fa(f.ymin)}`]);
  if (f.ymax) chips.push(["ymax", `تا سال ${fa(f.ymax)}`]);
  if (f.gear) chips.push(["gear", TRANSMISSIONS[f.gear] ?? f.gear]);
  if (f.fuel) chips.push(["fuel", FUELS[f.fuel] ?? f.fuel]);
  if (f.body) chips.push(["body", BODIES[f.body] ?? f.body]);
  const clear = () =>
    void navigate({ to: ".", search: { sort: f.sort, view: f.view }, replace: true, resetScroll: false });
  const filters = <Filters f={f} brands={brands} set={set} />;

  return (
    <>
      <PageHead
        title="خودروها"
        lead="هر کارت یک تیپ مشخص است. فیلترها در نشانی صفحه می‌مانند و می‌توانید نتیجه را برای کسی بفرستید."
      />
      <div className="wrap grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
        <aside aria-label="فیلترها" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto pe-2 pb-4">{filters}</div>
        </aside>
        <section aria-label="نتیجهٔ جست‌وجو" className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <p className="me-auto text-sm text-silver" aria-live="polite">
              {found.length ? `${fa(found.length)} تیپ پیدا شد` : "نتیجه‌ای پیدا نشد"}
            </p>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="lg:hidden">
                  <SlidersHorizontal />
                  فیلترها{chips.length > 0 && ` (${fa(chips.length)})`}
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                dir="rtl"
                className="flex w-[90vw] max-w-sm flex-col gap-0 border-none bg-card p-0"
              >
                <SheetTitle className="p-6 pb-4 text-xl font-bold">فیلتر خودروها</SheetTitle>
                <SheetDescription className="sr-only">نتیجه هم‌زمان به‌روز می‌شود.</SheetDescription>
                <div className="flex-1 overflow-y-auto px-6 pb-6">{filters}</div>
                <div className="border-t p-4">
                  <Button className="w-full" onClick={() => setOpen(false)}>
                    دیدن {fa(found.length)} نتیجه
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <div className="w-40">
              <Pick
                label="ترتیب نمایش"
                value={sort}
                onChange={(v) => set({ sort: v === "popular" ? undefined : v })}
                options={pairs(SORTS)}
              />
            </div>
            <div className="hidden rounded-lg border border-input p-0.5 sm:flex" role="group" aria-label="شیوهٔ نمایش">
              {(
                [
                  ["grid", "شبکه‌ای", LayoutGrid],
                  ["list", "فهرستی", List],
                ] as const
              ).map(([v, label, Icon]) => {
                const on = (f.view === "list" ? "list" : "grid") === v;
                return (
                  <Button
                    key={v}
                    variant="ghost"
                    size="icon-lg"
                    aria-label={label}
                    aria-pressed={on}
                    className={cn(on && "bg-accent text-primary")}
                    onClick={() => set({ view: v === "grid" ? undefined : v })}
                  >
                    <Icon />
                  </Button>
                );
              })}
            </div>
          </div>
          {chips.length > 0 && (
            <ul className="mb-6 flex flex-wrap gap-2">
              {chips.map(([k, label]) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => set({ [k]: undefined })}
                    className="flex min-h-9 items-center gap-2 rounded-lg bg-secondary px-3 text-sm hover:bg-accent"
                  >
                    {label}
                    <X className="size-3.5 text-muted-foreground" aria-label="حذف فیلتر" />
                  </button>
                </li>
              ))}
              <li>
                <Button variant="link" size="sm" onClick={clear}>
                  پاک کردن همه
                </Button>
              </li>
            </ul>
          )}
          {!found.length ? (
            <EmptyState
              title="خودرویی با این شرایط نداریم"
              text="یکی از فیلترها را بردارید یا بازهٔ قیمت و سال را بازتر کنید. تیپ‌های بدون قیمت در فیلتر قیمت دیده نمی‌شوند."
            >
              <Button onClick={clear}>پاک کردن فیلترها</Button>
            </EmptyState>
          ) : f.view === "list" ? (
            <ul className="border-t">
              {shown.map((c) => (
                <CarRow key={c.slug} car={c} />
              ))}
            </ul>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((c, i) => (
                <CarCard key={c.slug} car={c} eager={i < 3} />
              ))}
            </div>
          )}
          {shown.length < found.length && (
            <div className="mt-10 flex justify-center">
              <Button variant="outline" size="lg" onClick={() => set({ page: page + 1 })}>
                نمایش {fa(Math.min(PAGE, found.length - shown.length))} خودروی دیگر
              </Button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
