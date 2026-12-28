import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { z } from "zod";
import { CardSkeletons } from "@/components/car-card";
import { Pick } from "@/components/field";
import { listingYear, mileageText, NoPhoto, useBrandNames } from "@/components/listing-bits";
import { EmptyState, PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fa, shortToman, timeAgo } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { CITIES, CONDITIONS } from "@/lib/labels";
import { getListings } from "@/lib/listings.functions";

const str = z.string().optional().catch(undefined);
const schema = z.object({
  q: z.coerce.string().optional().catch(undefined),
  brand: str, city: str, condition: str, sort: str,
  max: z.number().optional().catch(undefined),
  page: z.number().optional().catch(undefined),
});
type S = z.infer<typeof schema>;
const query = (s: S) => {
  const data = {
    page: Math.min(500, Math.max(1, Math.trunc(s.page ?? 1))),
    ...(s.q && { q: s.q.slice(0, 60) }), ...(s.brand && { brand: s.brand }), ...(s.city && { city: s.city }),
    ...(s.condition && { condition: s.condition }), ...(s.sort && { sort: s.sort }), ...(s.max && s.max > 0 && { max: s.max }),
  };
  return queryOptions({ queryKey: ["listings", data], queryFn: () => getListings({ data }), staleTime: 60_000 });
};

export const Route = createFileRoute("/listings/")({
  validateSearch: schema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(query(deps)),
  head: () => pageHead("آگهی‌های خودرو", "خرید و فروش خودروی صفر و کارکرده با آگهی‌هایی که پیش از انتشار بررسی می‌شوند."),
  pendingComponent: () => <div className="wrap pt-24"><CardSkeletons /></div>,
  component: Listings,
});

const PRICES: [string, string][] = [["2000000000", "تا ۲ میلیارد"], ["4000000000", "تا ۴ میلیارد"], ["8000000000", "تا ۸ میلیارد"], ["15000000000", "تا ۱۵ میلیارد"]];

function Listings() {
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  // The first paint reuses the server copy: photo links are signed anew on every fetch.
  const { data } = useSuspenseQuery({ ...query(s), initialData: Route.useLoaderData() });
  const { brands, nameOf } = useBrandNames();
  const page = Math.max(1, Math.trunc(s.page ?? 1));
  const set = (p: Partial<S>) => void navigate({ to: ".", search: (prev) => ({ ...prev, page: undefined, ...p }), resetScroll: "page" in p });
  const filtered = Boolean(s.q || s.brand || s.city || s.condition || s.max);
  return (
    <>
      <PageHead title="آگهی‌های خودرو" lead="آگهی‌ها پس از بررسی منتشر می‌شوند. با فروشنده مستقیم پیام بگذارید و تا انتقال سند همهٔ مبلغ را نپردازید.">
        <Button asChild size="lg"><Link to="/sell">ثبت آگهی رایگان</Link></Button>
      </PageHead>
      <div className="wrap">
        <form role="search" onSubmit={(e) => { e.preventDefault(); set({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() || undefined }); }} className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(5,minmax(0,1fr))]">
          <Input name="q" type="search" defaultValue={s.q ?? ""} aria-label="مدل خودرو" placeholder="مدل خودرو" className="col-span-2 h-11 lg:col-span-1" onBlur={(e) => { const v = e.target.value.trim() || undefined; if (v !== s.q) set({ q: v }); }} />
          <Pick label="برند" all="همهٔ برندها" value={s.brand} onChange={(brand) => set({ brand })} options={brands.map((b) => [b.id, b.name_fa])} />
          <Pick label="شهر" all="همهٔ شهرها" value={s.city} onChange={(city) => set({ city })} options={CITIES.map((c) => [c, c])} />
          <Pick label="وضعیت" all="هر وضعیتی" value={s.condition} onChange={(condition) => set({ condition })} options={Object.entries(CONDITIONS)} />
          <Pick label="قیمت" all="هر قیمتی" value={s.max ? String(s.max) : undefined} onChange={(v) => set({ max: v ? Number(v) : undefined })} options={PRICES} />
          <Pick label="ترتیب" all="تازه‌ترین" value={s.sort} onChange={(sort) => set({ sort })} options={[["price_asc", "ارزان‌ترین"], ["price_desc", "گران‌ترین"]]} />
        </form>
        {!data.items.length ? (
          filtered ? (
            <EmptyState title="آگهی‌ای با این شرایط نیست" text="یکی از فیلترها را بردارید.">
              <Button onClick={() => void navigate({ to: ".", search: {} })}>پاک کردن فیلترها</Button>
            </EmptyState>
          ) : (
            <EmptyState title="هنوز آگهی فعالی نداریم" text="اولین آگهی را شما ثبت کنید. ثبت رایگان است و پس از بررسی منتشر می‌شود.">
              <Button asChild><Link to="/sell">ثبت آگهی</Link></Button>
            </EmptyState>
          )
        ) : (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((l) => (
                <li key={l.id} className="group relative overflow-hidden rounded-xl bg-card hover:bg-secondary">
                  <div className="aspect-3/2 overflow-hidden bg-muted">
                    {l.photo ? <img src={l.photo} alt={`${nameOf(l.brand_id)} ${l.model}`} loading="lazy" className="size-full object-cover transition-transform duration-700 ease-drive group-hover:scale-[1.045]" /> : <NoPhoto />}
                  </div>
                  <div className="p-5">
                    <h2 className="text-lg font-bold"><Link to="/listings/$id" params={{ id: l.id }} className="after:absolute after:inset-0">{nameOf(l.brand_id)} {l.model}</Link></h2>
                    <p className="text-sm text-silver">{listingYear(l)} · {mileageText(l.mileage)}</p>
                    <p className="mt-4 flex items-baseline justify-between border-t pt-4"><span className="text-xl font-bold">{shortToman(l.price)} <span className="text-xs font-normal text-muted-foreground">تومان</span></span><span className="text-xs text-muted-foreground">{l.city}، {timeAgo(l.created_at)}</span></p>
                  </div>
                </li>
              ))}
            </ul>
            {data.pages > 1 && (
              <nav aria-label="صفحه‌ها" className="mt-10 flex items-center justify-center gap-4">
                <Button variant="outline" size="icon" aria-label="صفحهٔ قبل" disabled={page <= 1} onClick={() => set({ page: page - 1 })}><ChevronRight /></Button>
                <span className="text-sm">{fa(page)} از {fa(data.pages)}</span>
                <Button variant="outline" size="icon" aria-label="صفحهٔ بعد" disabled={page >= data.pages} onClick={() => set({ page: page + 1 })}><ChevronLeft /></Button>
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}
