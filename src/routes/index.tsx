import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Search } from "lucide-react";
import { useState } from "react";
import hero from "@/assets/hero.webp.asset.json";
import heroMobile from "@/assets/hero-m.webp.asset.json";
import { BrandMark } from "@/components/brand-mark";
import { CarCard } from "@/components/car-card";
import { CarPhoto, carTitle } from "@/components/car-photo";
import { Pick } from "@/components/field";
import { Change } from "@/components/price";
import { Button } from "@/components/ui/button";
import { getHome } from "@/lib/catalog.functions";
import type { Car } from "@/lib/catalog-types";
import { fa, faDateTime, num, shortToman, yearSpan } from "@/lib/format";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  loader: () => getHome(),
  staleTime: 5 * 60_000,
  head: () => ({
    ...pageHead(
      "خودرو، قیمت روز و مقایسه",
      "مشخصات فنی، قیمت روز با نام منبع و مقایسهٔ خودروهای داخلی، مونتاژی و وارداتی بازار ایران.",
    ),
    links: [
      { rel: "preload", as: "image", href: hero.url, media: "(min-width: 1024px)" },
      { rel: "preload", as: "image", href: heroMobile.url, media: "(max-width: 1023px)" },
    ],
  }),
  component: Home,
});

const BUDGETS: [string, string][] = [
  ["2500000000", "تا ۲٫۵ میلیارد تومان"],
  ["4000000000", "تا ۴ میلیارد تومان"],
  ["7000000000", "تا ۷ میلیارد تومان"],
  ["10000000000", "تا ۱۰ میلیارد تومان"],
  ["20000000000", "تا ۲۰ میلیارد تومان"],
];

function HeroSearch({ brands }: { brands: [string, string][] }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState<string>();
  const [max, setMax] = useState<string>();
  return (
    <form
      role="search"
      aria-label="جست‌وجوی خودرو"
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({
          to: "/cars",
          search: {
            ...(q.trim() && { q: q.trim() }),
            ...(brand && { brand }),
            ...(max && { pmax: Number(max) }),
          },
        });
      }}
      className="grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <label className="flex h-11 items-center gap-3 rounded-lg border border-input bg-background/40 px-4 focus-within:ring-2 focus-within:ring-ring">
        <Search className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="sr-only">نام خودرو، تیپ یا کد موتور</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="نام خودرو، تیپ یا کد موتور"
          className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </label>
      <Pick label="برند" all="همهٔ برندها" value={brand} onChange={setBrand} options={brands} />
      <Pick label="بودجه" all="هر قیمتی" value={max} onChange={setMax} options={BUDGETS} />
      <Button type="submit">مشاهدهٔ خودروها</Button>
    </form>
  );
}

function SectionHead({
  title,
  lead,
  to,
  cta,
}: {
  title: string;
  lead?: string;
  to?: "/cars" | "/prices" | "/brands";
  cta?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-12">
      <div className="max-w-xl">
        <h2 className="text-3xl font-bold lg:text-4xl">{title}</h2>
        {lead && <p className="mt-3 text-muted-foreground">{lead}</p>}
      </div>
      {to && (
        <Link
          to={to}
          className="group flex items-center gap-2 text-sm font-semibold text-silver hover:text-primary"
        >
          {cta}
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
        </Link>
      )}
    </div>
  );
}

function PriceBoard({ cars }: { cars: Car[] }) {
  return (
    <ul className="border-t">
      {cars.map((c) => {
        const p = c.price;
        if (!p?.market || !p.marketAt) return null;
        return (
          <li key={c.slug} className="border-b">
            <Link
              to="/cars/$slug"
              params={{ slug: c.slug }}
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-4 transition-colors hover:bg-card sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_5rem] sm:px-3"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold group-hover:text-primary">
                  {carTitle(c)}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{c.trim_name}</span>
              </span>
              <span className="hidden text-xs text-muted-foreground sm:block">
                {faDateTime(p.marketAt, p.marketHasTime)}
                <span className="block text-silver">{p.marketSource}</span>
              </span>
              <span className="text-left text-lg font-bold">
                {shortToman(p.market)}
                <span className="ms-1.5 text-xs font-normal text-muted-foreground">تومان</span>
              </span>
              <span className="col-start-2 text-left sm:col-start-auto">
                <Change now={p.market} before={p.previousMarket} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Duel({ a, b }: { a: Car; b: Car }) {
  const rows: [string, number | null, number | null, string][] = [
    ["قدرت", a.power_hp, b.power_hp, "اسب بخار"],
    ["گشتاور", a.torque_nm, b.torque_nm, "نیوتن‌متر"],
    ["طول", a.length_mm, b.length_mm, "میلی‌متر"],
  ];
  return (
    <section className="reveal mt-28 bg-card lg:mt-40">
      <div className="grid lg:grid-cols-2">
        {[a, b].map((c) => (
          <CarPhoto key={c.slug} car={c} className="aspect-16/10 lg:aspect-16/9" />
        ))}
      </div>
      <div className="wrap grid gap-12 py-14 lg:grid-cols-[1fr_1.4fr] lg:py-20">
        <div>
          <h2 className="text-3xl font-bold lg:text-4xl">
            {carTitle(a)} یا {carTitle(b)}؟
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            تا چهار خودرو را کنار هم بگذارید؛ موتور، ابعاد، مصرف و قیمت در یک جدول، با عددهای هم‌واحد.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link to="/compare" search={{ cars: `${a.slug},${b.slug}` }}>
              این دو را مقایسه کن
            </Link>
          </Button>
        </div>
        <dl className="space-y-7">
          {rows.map(([label, x, y, unit]) => {
            if (!x || !y) return null;
            const max = Math.max(x, y);
            return (
              <div key={label}>
                <dt className="mb-2 text-sm text-muted-foreground">
                  {label} ({unit})
                </dt>
                {[
                  [a, x],
                  [b, y],
                ].map(([c, v]) => (
                  <dd
                    key={(c as Car).slug}
                    className="mb-1.5 grid grid-cols-[4rem_minmax(0,1fr)_4rem] items-center gap-3 text-sm"
                  >
                    <span className="truncate text-silver">{(c as Car).model_fa}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-accent">
                      <span
                        className={`block h-full rounded-full ${v === max ? "bg-primary" : "bg-silver/50"}`}
                        style={{ width: `${((v as number) / max) * 100}%` }}
                      />
                    </span>
                    <span className="text-left font-bold">{num(v as number)}</span>
                  </dd>
                ))}
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}

function MakerRow({ title, text, id, cars }: { title: string; text: string; id: string; cars: Car[] }) {
  return (
    <div className="grid gap-6 border-t py-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
      <div>
        <h3 className="text-2xl font-bold">{title}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{text}</p>
        <Link
          to="/brands/$id"
          params={{ id }}
          className="mt-4 inline-block text-sm font-semibold text-primary underline-offset-8 hover:underline"
        >
          همهٔ محصولات
        </Link>
      </div>
      <ul className="no-bar -mx-[clamp(1rem,4vw,3.5rem)] flex snap-x gap-4 overflow-x-auto px-[clamp(1rem,4vw,3.5rem)] lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
        {cars.map((c) => (
          <li key={c.slug} className="w-52 shrink-0 snap-start lg:w-auto">
            <Link to="/cars/$slug" params={{ slug: c.slug }} className="group block">
              <CarPhoto
                car={c}
                className="aspect-4/5 rounded-xl"
                imgClassName="transition-transform duration-700 ease-drive group-hover:scale-105"
              />
              <span className="mt-3 block font-semibold group-hover:text-primary">{c.model_fa}</span>
              <span className="block text-xs text-muted-foreground">
                {c.price?.market ? `${shortToman(c.price.market)} تومان` : (yearSpan(c) ?? "")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Home() {
  const d = Route.useLoaderData();
  const [lead, ...rest] = d.popular;
  const [a, b] = d.pair;
  return (
    <>
      <section className="relative -mt-18 overflow-hidden lg:-mt-20">
        <div className="relative lg:absolute lg:inset-0">
          <picture>
            <source media="(min-width: 1024px)" srcSet={hero.url} />
            <img
              src={heroMobile.url}
              alt="سدان لوکس تیره در نور باریک یک سالن بتنی"
              width={950}
              height={888}
              fetchPriority="high"
              className="hero-car hero-parallax h-[52svh] w-full object-cover object-[30%_60%] lg:h-full lg:object-center"
            />
          </picture>
          <div className="absolute inset-0 bg-linear-to-t from-background via-transparent to-transparent" />
        </div>
        <div className="wrap relative flex flex-col lg:min-h-[min(100svh,58rem)] lg:pt-28">
          <div className="hero-copy -mt-10 max-w-xl lg:my-auto lg:mt-auto">
            <h1 className="text-[2.6rem] leading-[1.25] font-extrabold sm:text-6xl lg:text-7xl">
              خودرو را با عدد بشناس
            </h1>
            <p className="mt-5 max-w-md text-base text-silver sm:text-lg">
              مشخصات، قیمت روز و مقایسهٔ {fa(d.counts.models)} مدل بازار ایران؛ هر عدد با نام منبع و تاریخش.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/cars">مشاهدهٔ خودروها</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/prices">قیمت روز</Link>
              </Button>
            </div>
          </div>
          <div className="mt-12 pb-4 lg:mt-16 lg:pb-10">
            <HeroSearch brands={d.brands.map((x) => [x.id, x.name_fa])} />
          </div>
        </div>
      </section>

      <section aria-label="برندهای خودرو" className="mt-10 lg:mt-14">
        <ul className="no-bar flex snap-x scroll-px-[clamp(1rem,4vw,3.5rem)] gap-3 overflow-x-auto px-[clamp(1rem,4vw,3.5rem)] py-1">
          {d.brands
            .filter((x) => x.logo_url)
            .map((x) => (
              <li key={x.id} className="shrink-0 snap-start">
                <Link
                  to="/brands/$id"
                  params={{ id: x.id }}
                  className="group block w-28 text-center"
                >
                  <BrandMark
                    brand={x}
                    className="h-20 transition-transform duration-300 group-hover:-translate-y-1"
                  />
                  <span className="mt-2 block text-xs text-silver group-hover:text-primary">
                    {x.name_fa}
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </section>

      <section className="wrap mt-24 lg:mt-36">
        <SectionHead
          title="خودروهای محبوب"
          lead="گزیده‌ای از مدل‌های شناخته‌شدهٔ بازار ایران."
          to="/cars"
          cta="همهٔ خودروها"
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {lead && <CarCard car={lead} large className="sm:col-span-2 lg:row-span-2" />}
          {rest.slice(0, 4).map((c) => (
            <CarCard key={c.slug} car={c} className="reveal" />
          ))}
        </div>
      </section>

      <section className="wrap mt-24 grid gap-10 lg:mt-36 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-3xl font-bold lg:text-4xl">قیمت روز</h2>
          <p className="mt-3 text-muted-foreground">
            آخرین قیمت بازار آزاد که منابع نام‌برده گزارش کرده‌اند. درصد تغییر نسبت به ثبت پیشین همان خودرو است.
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link to="/prices">جدول کامل قیمت‌ها</Link>
          </Button>
        </div>
        <PriceBoard cars={d.board} />
      </section>

      {a && b && <Duel a={a} b={b} />}

      <section className="wrap mt-24 lg:mt-36">
        <SectionHead
          title="ساخت ایران"
          lead="محصولات دو گروه بزرگ خودروسازی کشور، جدا از برندهای مونتاژی و وارداتی."
        />
        <MakerRow
          title="ایران‌خودرو"
          text="تارا، دنا، سورن، رانا، ری‌را و پژوهای ساخت داخل."
          id="ikco"
          cars={d.ikco}
        />
        <MakerRow
          title="سایپا و پارس‌خودرو"
          text="شاهین، اطلس، کوییک، ساینا، آریا و خانوادهٔ تیبا و پراید."
          id="saipa"
          cars={d.saipa}
        />
      </section>

      <section className="wrap mt-24 lg:mt-32">
        <SectionHead
          title="تازه‌های بازار"
          lead="جدیدترین مدل‌هایی که هنوز در خط تولیدند."
          to="/cars"
          cta="جدیدترین‌ها"
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {d.newest.map((c) => (
            <CarCard key={c.slug} car={c} className="reveal" />
          ))}
        </div>
      </section>
    </>
  );
}
