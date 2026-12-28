import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BrandMark } from "@/components/brand-mark";
import { CarCard } from "@/components/car-card";
import { EmptyState } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { catalogQuery } from "@/lib/catalog-query";
import { fa, shortToman } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { sortCars } from "@/lib/search";

export const Route = createFileRoute("/brands/$id")({
  loader: async ({ context, params }) => {
    const { brands, cars } = await context.queryClient.ensureQueryData(catalogQuery);
    const brand = brands.find((b) => b.id === params.id);
    if (!brand) throw notFound();
    // Pars Khodro and other plants sell under another badge, so list by maker's group as well.
    const own = cars.filter(
      (c) => c.brand_id === brand.id || (brand.brand_group === "iranian" && c.owner_group === brand.parent_group),
    );
    return { brand, cars: sortCars(own, "popular") };
  },
  staleTime: 5 * 60_000,
  head: ({ loaderData: d }) =>
    d
      ? pageHead(`خودروهای ${d.brand.name_fa}`, `مدل‌ها، تیپ‌ها و قیمت روز خودروهای ${d.brand.name_fa} (${d.brand.name_en}).`)
      : pageHead("برند پیدا نشد", "این برند در فهرست نیست."),
  notFoundComponent: () => (
    <div className="wrap py-28">
      <h1 className="text-4xl font-bold">این برند در فهرست نیست</h1>
      <Button asChild className="mt-6"><Link to="/brands">همهٔ برندها</Link></Button>
    </div>
  ),
  component: BrandPage,
});

function BrandPage() {
  const { brand, cars } = Route.useLoaderData();
  const prices = cars.flatMap((c) => c.price?.market ?? []);
  const models = new Set(cars.map((c) => c.model_key)).size;
  return (
    <>
      <header className="wrap grid items-center gap-8 pt-10 pb-12 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-14 lg:pt-16">
        <BrandMark brand={brand} className="size-40 p-7 lg:size-52 lg:p-9" />
        <div>
          <p className="badge-type text-right text-primary" dir="ltr">{brand.name_en}</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-6xl">{brand.name_fa}</h1>
          {brand.description && <p className="mt-4 max-w-xl text-silver">{brand.description}</p>}
          <p className="mt-4 text-sm text-muted-foreground">
            {[
              brand.country,
              brand.parent_group && `گروه مالک: ${brand.parent_group}`,
              models > 0 && `${fa(models)} مدل، ${fa(cars.length)} تیپ`,
              prices.length > 1 && `بازار از ${shortToman(Math.min(...prices))} تا ${shortToman(Math.max(...prices))} تومان`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </header>
      <section aria-label="خودروها" className="wrap">
        {cars.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cars.map((c, i) => <CarCard key={c.slug} car={c} eager={i < 4} />)}
          </div>
        ) : (
          <EmptyState
            title="هنوز مدلی ثبت نشده"
            text="نام این برند تأیید شده اما برای مدل‌هایش منبع فنی معتبری پیدا نکرده‌ایم. حدس نمی‌زنیم؛ پس از بررسی اضافه می‌شود."
          >
            <Button asChild variant="outline"><Link to="/brands">برندهای دیگر</Link></Button>
          </EmptyState>
        )}
      </section>
    </>
  );
}
