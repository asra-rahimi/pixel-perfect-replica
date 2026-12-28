import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, ExternalLink, Heart, Scale, Share2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { CartButton, toggleCompare, toggleFavorite } from "@/components/car-actions";
import { CarCard } from "@/components/car-card";
import { CarPhoto, carTitle } from "@/components/car-photo";
import { Change, STALE_DAYS } from "@/components/price";
import { PriceChart } from "@/components/price-chart";
import { Button } from "@/components/ui/button";
import { Verification } from "@/components/verification";
import { getCar } from "@/lib/catalog.functions";
import type { CarDetail, PricePoint } from "@/lib/catalog-types";
import {
  CALENDAR_LABEL,
  daysSince,
  dec,
  fa,
  faDateTime,
  num,
  shortToman,
  toman,
  yearSpan,
} from "@/lib/format";
import { pageHead } from "@/lib/head";
import { ASPIRATIONS, BODIES, DRIVES, FUELS, ORIGINS, TRANSMISSIONS, VERIFICATION } from "@/lib/labels";
import { useUserState } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cars/$slug")({
  loader: async ({ params }) => {
    const data = await getCar({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  staleTime: 5 * 60_000,
  head: ({ loaderData: d }) => {
    if (!d) return pageHead("خودرو پیدا نشد", "این خودرو در فهرست نیست.");
    const t = `${carTitle(d.car)} ${d.car.trim_name}`;
    return pageHead(t, `مشخصات فنی، قیمت روز و مقایسهٔ ${t} (${d.car.model_en}).`);
  },
  notFoundComponent: () => (
    <div className="wrap py-28">
      <h1 className="text-4xl font-bold">این خودرو در فهرست نیست</h1>
      <Button asChild className="mt-6">
        <Link to="/cars">دیدن همهٔ خودروها</Link>
      </Button>
    </div>
  ),
  component: CarPage,
});

function Gallery({ car }: { car: CarDetail }) {
  const [i, setI] = useState(0);
  const n = car.images.length;
  const image = car.images[i] ?? null;
  const move = (d: number) => setI((v) => (v + d + n) % n);
  return (
    <section
      aria-label="گالری تصاویر"
      onKeyDown={(e) => {
        if (n < 2) return;
        if (e.key === "ArrowLeft") move(1);
        if (e.key === "ArrowRight") move(-1);
      }}
    >
      <div className="relative">
        <CarPhoto
          car={car}
          image={image}
          eager
          className="aspect-3/2 lg:aspect-16/10 lg:rounded-l-xl"
        />
        {n > 1 && (
          <div className="absolute bottom-4 left-4 flex items-center gap-1 rounded-lg bg-background/85 p-1">
            <Button variant="ghost" size="icon-lg" aria-label="تصویر قبلی" onClick={() => move(-1)}>
              <ChevronRight />
            </Button>
            <span className="min-w-12 text-center text-sm" aria-live="polite">
              {fa(i + 1)} از {fa(n)}
            </span>
            <Button variant="ghost" size="icon-lg" aria-label="تصویر بعدی" onClick={() => move(1)}>
              <ChevronLeft />
            </Button>
          </div>
        )}
      </div>
      {image && (
        <p className="px-4 pt-3 text-xs text-muted-foreground lg:px-0">
          {image.global_name && (
            <span className="ms-0 me-2 text-silver">
              عکس نسخهٔ جهانی: <bdi className="font-latin">{image.global_name}</bdi>.
            </span>
          )}
          عکس:{" "}
          <a href={image.page} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-primary">
            <bdi>{image.author}</bdi>
          </a>
          ، <bdi className="font-latin">{image.license}</bdi>
        </p>
      )}
    </section>
  );
}

function Rows({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  return (
    <div>
      <h3 className="mb-3 text-lg font-bold">{title}</h3>
      <dl className="border-t">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-4 border-b py-3 text-sm">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className={v ? "font-medium" : "text-muted-foreground/70"}>{v || "ثبت نشده"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const unit = (v: number | null, u: string) => (v === null ? null : `${num(v)} ${u}`);
const latin = (v: string | null) => (v ? <bdi className="font-latin">{v}</bdi> : null);

function PriceBox({ car }: { car: CarDetail }) {
  const p = car.price;
  const fav = useUserState((s) => s.favorites).includes(car.slug);
  const cmp = useUserState((s) => s.compare).includes(car.slug);
  const old = p?.marketAt ? daysSince(p.marketAt) > STALE_DAYS : false;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: carTitle(car), url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        toast.success("پیوند صفحه کپی شد");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) toast.error("کپی نشد؛ نشانی را از بالای مرورگر بردارید.");
    }
  };
  return (
    <div>
      {p?.market && p.marketAt ? (
        <>
          <p className="text-sm text-muted-foreground">قیمت بازار آزاد{p.modelYear ? `، مدل ${fa(p.modelYear)}` : ""}</p>
          <p className="mt-1 text-3xl font-extrabold sm:text-4xl">{toman(p.market)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <Change now={p.market} before={p.previousMarket} />
            <span className={old ? "text-warning" : "text-muted-foreground"}>
              {old && "قدیمی: "}
              {faDateTime(p.marketAt, p.marketHasTime)}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            منبع:{" "}
            {p.marketSourceUrl ? (
              <a href={p.marketSourceUrl} target="_blank" rel="noreferrer" className="text-silver underline underline-offset-4 hover:text-primary">
                {p.marketSource}
              </a>
            ) : (
              p.marketSource
            )}
          </p>
        </>
      ) : (
        <>
          <p className="text-2xl font-bold">قیمت بازار ثبت نشده</p>
          <p className="mt-2 text-sm text-muted-foreground">
            منبع معتبری برای این تیپ نداریم. می‌توانید آن را به سبد اضافه کنید تا قیمت برایتان استعلام شود.
          </p>
        </>
      )}
      {p?.factory && p.factoryAt && (
        <p className="mt-5 border-t pt-4 text-sm text-silver">
          قیمت کارخانه: <strong className="text-foreground">{toman(p.factory)}</strong>
          <span className="block text-xs text-muted-foreground">
            {p.factorySource}، {faDateTime(p.factoryAt, p.factoryHasTime)}
          </span>
        </p>
      )}
      <div className="mt-7 space-y-3">
        <CartButton slug={car.slug} title={`${carTitle(car)} ${car.trim_name}`} />
        <div className="grid grid-cols-[1fr_1fr_auto] gap-3">
          <Button variant="outline" aria-pressed={cmp} onClick={() => toggleCompare(car.slug)}>
            <Scale className={cn(cmp && "text-primary")} />
            {cmp ? "در مقایسه" : "مقایسه"}
          </Button>
          <Button variant="outline" aria-pressed={fav} onClick={() => toggleFavorite(car.slug)}>
            <Heart className={cn(fav && "fill-primary text-primary")} />
            {fav ? "ذخیره شد" : "ذخیره"}
          </Button>
          <Button variant="outline" size="icon" aria-label="اشتراک‌گذاری" onClick={() => void share()}>
            <Share2 />
          </Button>
        </div>
      </div>
    </div>
  );
}

function PriceHistory({ prices }: { prices: PricePoint[] }) {
  return (
    <section aria-labelledby="history" className="mt-20 lg:mt-28">
      <h2 id="history" className="mb-8 text-3xl font-bold">روند قیمت</h2>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
        <PriceChart points={prices} />
        {prices.length > 0 && (
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">همهٔ قیمت‌های ثبت‌شده</caption>
              <thead className="sticky top-0 bg-background text-muted-foreground">
                <tr className="border-b text-start">
                  <th className="py-2 text-start font-normal">تاریخ و منبع</th>
                  <th className="py-2 text-end font-normal">بازار</th>
                  <th className="py-2 text-end font-normal">کارخانه</th>
                </tr>
              </thead>
              <tbody>
                {[...prices].reverse().map((p) => (
                  <tr key={p.id} className="border-b">
                    <td className="py-2.5">
                      {faDateTime(p.observed_at, p.has_time)}
                      <span className="block text-xs text-muted-foreground">
                        {p.source_url ? (
                          <a href={p.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-primary">
                            {p.source_name}
                          </a>
                        ) : (
                          p.source_name
                        )}
                      </span>
                    </td>
                    <td className="py-2.5 text-end font-semibold">{p.market_price ? shortToman(p.market_price) : "—"}</td>
                    <td className="py-2.5 text-end text-silver">{p.factory_price ? shortToman(p.factory_price) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function CarPage() {
  const { car, brand, prices, siblings, similar } = Route.useLoaderData();
  const years = yearSpan(car);
  const v = VERIFICATION[car.verification_status];
  const cal = CALENDAR_LABEL[car.calendar];
  const strip: [string, string | null, string][] = [
    ["قدرت", car.power_hp ? num(car.power_hp) : null, "اسب بخار"],
    ["گشتاور", car.torque_nm ? num(car.torque_nm) : null, "نیوتن‌متر"],
    ["حجم موتور", car.displacement_cc ? num(car.displacement_cc) : null, "سی‌سی"],
    ["مصرف ترکیبی", car.consumption_l100 ? dec(car.consumption_l100) : null, "لیتر در ۱۰۰ کیلومتر"],
  ];
  const known = strip.filter(([, x]) => x);
  return (
    <article>
      <nav aria-label="مسیر صفحه" className="wrap py-4 text-sm text-muted-foreground">
        <Link to="/cars" className="hover:text-primary">خودروها</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <Link to="/brands/$id" params={{ id: brand.id }} className="hover:text-primary">{brand.name_fa}</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span aria-current="page" className="text-silver">{car.model_fa}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-14 lg:ps-[max(clamp(1rem,4vw,3.5rem),calc((100vw-88rem)/2+3.5rem))]">
        <div className="order-2 px-[clamp(1rem,4vw,3.5rem)] lg:order-1 lg:px-0 lg:py-6">
          <p className="badge-type text-right text-lg text-primary" dir="ltr">{car.model_en}</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">{carTitle(car)}</h1>
          <p className="mt-2 text-lg text-silver">{car.trim_name}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            {ORIGINS[car.origin]} · {BODIES[car.body_type]} · {years ? `${years} (تقویم ${cal})` : "سال تولید ثبت نشده"}
          </p>
          <div className="mt-8 border-t pt-7">
            <PriceBox car={car} />
          </div>
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <Gallery car={car} />
        </div>
      </div>

      <div className="wrap">
        {known.length > 0 && (
          <dl className="mt-14 grid grid-cols-2 gap-y-8 border-y py-8 lg:mt-20 lg:flex lg:justify-between lg:py-10">
            {known.map(([k, x, u]) => (
              <div key={k}>
                <dt className="text-sm text-muted-foreground">{k}</dt>
                <dd className="mt-1">
                  <span className="text-4xl font-extrabold lg:text-5xl">{x}</span>
                  <span className="ms-2 text-xs text-silver">{u}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}

        {car.summary && (
          <p className="mt-14 max-w-3xl text-xl leading-loose text-silver lg:text-2xl lg:leading-loose">{car.summary}</p>
        )}

        <section aria-labelledby="specs" className="mt-14 lg:mt-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="specs" className="text-3xl font-bold">مشخصات</h2>
            <div className="max-w-md text-sm text-muted-foreground">
              <Verification status={car.verification_status} className="text-sm" />
              <p className="mt-1">
                {v.hint}
                {car.source_name && car.source_url && (
                  <>
                    {" "}
                    <a href={car.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-silver underline underline-offset-4 hover:text-primary">
                      <bdi>{car.source_name}</bdi>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
            <Rows
              title="موتور و انتقال قدرت"
              rows={[
                ["کد موتور", car.engine_code && (
                  <Link to="/engines" search={{ code: car.engine_code }} className="text-primary underline-offset-4 hover:underline">
                    {latin(car.engine_code)}
                  </Link>
                )],
                ["خانوادهٔ موتور", latin(car.engine_family)],
                ["حجم موتور", unit(car.displacement_cc, "سی‌سی")],
                ["قدرت", unit(car.power_hp, "اسب بخار")],
                ["گشتاور", unit(car.torque_nm, "نیوتن‌متر")],
                ["تنفس", car.aspiration && ASPIRATIONS[car.aspiration]],
                ["سوخت", FUELS[car.fuel_type]],
                ["گیربکس", car.gearbox ?? (car.transmission && TRANSMISSIONS[car.transmission])],
                ["محور محرک", car.drivetrain && DRIVES[car.drivetrain]],
                ["مصرف ترکیبی", car.consumption_l100 && `${dec(car.consumption_l100)} لیتر در ۱۰۰ کیلومتر`],
              ]}
            />
            <div className="space-y-12">
              <Rows
                title="هویت و تولید"
                rows={[
                  ["سازنده", car.manufacturer],
                  ["گروه مالک", car.owner_group],
                  ["نوع عرضه", ORIGINS[car.origin]],
                  ["سال‌های تولید", years && `${years} (${cal})`],
                  ["سال مدل", car.model_year && fa(car.model_year)],
                  ["سال ورود به ایران", car.origin === "imported" ? car.import_year && fa(car.import_year) : "تولید داخل کشور"],
                ]}
              />
              <Rows
                title="بدنه و ابعاد"
                rows={[
                  ["نوع بدنه", BODIES[car.body_type]],
                  ["طول", unit(car.length_mm, "میلی‌متر")],
                  ["عرض", unit(car.width_mm, "میلی‌متر")],
                  ["ارتفاع", unit(car.height_mm, "میلی‌متر")],
                  ["فاصلهٔ محوری", unit(car.wheelbase_mm, "میلی‌متر")],
                ]}
              />
              {car.features.length > 0 && (
                <div>
                  <h3 className="mb-3 text-lg font-bold">امکانات</h3>
                  <ul className="list-inside list-disc space-y-1 text-sm text-silver">
                    {car.features.map((x) => <li key={x}>{x}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>

        <PriceHistory prices={prices} />

        {siblings.length > 1 && (
          <section aria-labelledby="trims" className="mt-20 lg:mt-28">
            <h2 id="trims" className="mb-6 text-3xl font-bold">تیپ‌های {car.model_fa}</h2>
            <ul className="border-t">
              {siblings.map((s) => (
                <li key={s.slug} className="border-b">
                  <Link
                    to="/cars/$slug"
                    params={{ slug: s.slug }}
                    aria-current={s.slug === car.slug ? "page" : undefined}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 hover:text-primary sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                  >
                    <span className={cn("font-semibold", s.slug === car.slug && "text-primary")}>
                      {s.trim_name}
                      {s.slug === car.slug && <span className="ms-2 text-xs font-normal text-muted-foreground">همین صفحه</span>}
                    </span>
                    <span className="hidden text-sm text-muted-foreground sm:block">{s.gearbox}</span>
                    <span className="hidden text-sm text-muted-foreground sm:block">{latin(s.engine_code)}</span>
                    <span className="text-left font-bold">
                      {s.price?.market ? shortToman(s.price.market) : <span className="text-sm font-normal text-muted-foreground">بدون قیمت</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {similar.length > 0 && (
          <section aria-labelledby="similar" className="mt-20 lg:mt-28">
            <h2 id="similar" className="mb-8 text-3xl font-bold">خودروهای مشابه</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((c) => <CarCard key={c.slug} car={c} />)}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
