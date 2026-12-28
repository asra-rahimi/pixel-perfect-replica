import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { loadCar, loadCatalog, publicDb } from "./catalog.server";
import { onePerModel, sortCars, toGregorianYear } from "./search";

export const getCatalog = createServerFn({ method: "GET" }).handler(() => loadCatalog());

export const getCar = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string() }).parse(d))
  .handler(({ data }) => loadCar(data.slug));

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const { brands, cars } = await loadCatalog();
  const shown = cars.filter((c) => c.image);
  const popular = onePerModel(sortCars(shown, "popular")).slice(0, 7);
  const taken = new Set(popular.map((c) => c.model_key));
  const newest = onePerModel(
    sortCars(
      shown.filter((c) => c.in_production && c.production_year_from && !taken.has(c.model_key)),
      "newest",
    ),
  )
    .filter((c) => toGregorianYear(c.production_year_from ?? 0) >= 2021)
    .slice(0, 6);
  const iranian = onePerModel(
    sortCars(
      shown.filter((c) => c.origin === "iranian"),
      "popular",
    ),
  );
  const byOwner = (g: string) => iranian.filter((c) => c.owner_group === g).slice(0, 5);
  const board = onePerModel(
    sortCars(
      cars.filter((c) => c.price?.market && c.price.previousMarket),
      "popular",
    ),
  ).slice(0, 8);
  const pair = ["tara-v1", "shahin-g"].flatMap((s) => cars.find((c) => c.slug === s) ?? []);
  return {
    brands,
    popular,
    newest,
    ikco: byOwner("گروه صنعتی ایران‌خودرو"),
    saipa: byOwner("گروه سایپا"),
    board,
    pair,
    counts: {
      cars: cars.length,
      models: new Set(cars.map((c) => c.model_key)).size,
      brands: brands.length,
      priced: cars.filter((c) => c.price).length,
    },
  };
});

export const getReviewQueue = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicDb()
    .from("review_queue")
    .select("id,name,note")
    .order("name");
  if (error) throw error;
  return data;
});
