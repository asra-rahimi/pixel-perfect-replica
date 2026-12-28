import { createFileRoute, Link } from "@tanstack/react-router";
import { BrandMark } from "@/components/brand-mark";
import { PageHead } from "@/components/page-head";
import { catalogQuery } from "@/lib/catalog-query";
import { getReviewQueue } from "@/lib/catalog.functions";
import { fa } from "@/lib/format";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/brands/")({
  loader: async ({ context }) => {
    const [catalog, queue] = await Promise.all([
      context.queryClient.ensureQueryData(catalogQuery),
      getReviewQueue(),
    ]);
    const counts: Record<string, number> = {};
    for (const k of new Set(catalog.cars.map((c) => `${c.brand_id}|${c.model_key}`))) {
      const id = k.split("|")[0] ?? "";
      counts[id] = (counts[id] ?? 0) + 1;
    }
    return { brands: catalog.brands, counts, queue };
  },
  staleTime: 5 * 60_000,
  head: () =>
    pageHead("برندها", "برندهای ایرانی، برندهای بازار ایران و خودروسازان جهانی با فهرست مدل‌هایشان."),
  component: Brands,
});

const GROUPS: [string, string, string][] = [
  ["iranian", "خودروسازان ایرانی", "سازندگان داخلی. پارس‌خودرو زیر مجموعهٔ گروه سایپا آمده و نام سازنده در هر خودرو جدا نوشته شده است."],
  ["iran_market", "برندهای بازار ایران", "نام‌های مونتاژی و چینی که با نمایندگی یا خط تولید در ایران عرضه می‌شوند."],
  ["international", "خودروسازان جهانی", "برندهایی که بیشتر از راه واردات یا مونتاژ قدیمی وارد بازار شده‌اند."],
];

function Brands() {
  const { brands, counts, queue } = Route.useLoaderData();
  return (
    <>
      <PageHead title="برندها" lead="نام برند، سازنده و گروه مالک را جدا از هم ثبت می‌کنیم." />
      <div className="wrap space-y-20">
        {GROUPS.map(([g, title, text]) => (
          <section key={g} aria-label={title}>
            <h2 className="text-2xl font-bold">{title}</h2>
            <p className="mt-2 mb-8 max-w-2xl text-muted-foreground">{text}</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {brands
                .filter((b) => b.brand_group === g)
                .map((b) => (
                  <li key={b.id}>
                    <Link to="/brands/$id" params={{ id: b.id }} className="group block">
                      <BrandMark brand={b} className="h-28 p-5 transition-transform duration-300 group-hover:-translate-y-1" />
                      <span className="mt-3 block font-semibold group-hover:text-primary">{b.name_fa}</span>
                      <span className="block text-xs text-muted-foreground">
                        {counts[b.id] ? `${fa(counts[b.id] ?? 0)} مدل` : "در انتظار ثبت مدل"}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
        {queue.length > 0 && (
          <section aria-label="نام‌های نیازمند بررسی" className="border-t pt-10">
            <h2 className="text-2xl font-bold">نام‌های نیازمند بررسی</h2>
            <p className="mt-2 mb-6 max-w-2xl text-muted-foreground">
              این نام‌ها را تا پیدا شدن سند معتبر وارد فهرست خودروها نمی‌کنیم.
            </p>
            <dl className="max-w-3xl">
              {queue.map((q) => (
                <div key={q.id} className="grid gap-1 border-b py-4 sm:grid-cols-[10rem_1fr]">
                  <dt className="font-semibold">{q.name}</dt>
                  <dd className="text-sm text-muted-foreground">{q.note}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </>
  );
}
