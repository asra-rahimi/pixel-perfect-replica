import { createFileRoute, Link } from "@tanstack/react-router";
import { CarCard } from "@/components/car-card";
import { EmptyState, PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { catalogQuery } from "@/lib/catalog-query";
import { pageHead } from "@/lib/head";
import { useUserState } from "@/lib/store";

export const Route = createFileRoute("/favorites")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  staleTime: 5 * 60_000,
  head: () => pageHead("علاقه‌مندی‌ها", "خودروهایی که برای بررسی بعدی نگه داشته‌اید."),
  component: Favorites,
});

function Favorites() {
  const { cars } = Route.useLoaderData();
  const mine = useUserState((s) => s.favorites).flatMap((s) => cars.find((c) => c.slug === s) ?? []);
  return (
    <>
      <PageHead title="علاقه‌مندی‌ها" lead="با ورود به حساب، این فهرست را در همهٔ دستگاه‌هایتان می‌بینید." />
      <div className="wrap">
        {mine.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((c) => <CarCard key={c.slug} car={c} />)}
          </div>
        ) : (
          <EmptyState title="هنوز چیزی نگه نداشته‌اید" text="روی نشان قلب هر خودرو بزنید تا اینجا بماند.">
            <Button asChild><Link to="/cars">دیدن خودروها</Link></Button>
          </EmptyState>
        )}
      </div>
    </>
  );
}
