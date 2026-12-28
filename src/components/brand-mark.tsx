import type { Brand } from "@/lib/catalog-types";

/** Real brand logo on a light plate; brands without a verified logo file get their name instead. */
export function BrandMark({
  brand,
  className = "",
}: {
  brand: Pick<Brand, "name_en" | "logo_url">;
  className?: string;
}) {
  return (
    <span
      className={`grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden rounded-lg bg-plate p-3 text-plate-foreground ${className}`}
    >
      {brand.logo_url ? (
        <img
          src={brand.logo_url}
          alt=""
          loading="lazy"
          className="size-full min-h-0 object-contain"
          draggable={false}
        />
      ) : (
        <span className="badge-type max-w-full truncate text-sm" dir="ltr">
          {brand.name_en}
        </span>
      )}
    </span>
  );
}
