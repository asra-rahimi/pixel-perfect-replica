import { useQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/catalog-query";
import { fa, num } from "@/lib/format";

export const listingYear = (l: { year: number; calendar: string }) => `${fa(l.year)} ${l.calendar === "jalali" ? "شمسی" : "میلادی"}`;
export const mileageText = (km: number) => (km === 0 ? "صفر کیلومتر" : `${num(km)} کیلومتر`);

export function useBrandNames() {
  const { data } = useQuery(catalogQuery);
  const brands = data?.brands ?? [];
  return { brands, nameOf: (id: string) => brands.find((b) => b.id === id)?.name_fa ?? "" };
}
export function NoPhoto() {
  return <div className="grid size-full place-items-center bg-linear-to-b from-accent to-card text-sm text-muted-foreground">بدون عکس</div>;
}
