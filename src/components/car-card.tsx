import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { Car } from "@/lib/catalog-types";
import { CALENDAR_LABEL, yearSpan } from "@/lib/format";
import { TRANSMISSIONS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { CompareButton, FavoriteButton } from "./car-actions";
import { CarPhoto, carTitle } from "./car-photo";
import { CardPrice } from "./price";

export function CarCard({
  car,
  large = false,
  eager = false,
  className,
}: {
  car: Car;
  large?: boolean;
  eager?: boolean;
  className?: string;
}) {
  const title = carTitle(car);
  const years = yearSpan(car);
  return (
    <article
      className={cn(
        "group/card relative flex min-w-0 flex-col overflow-hidden rounded-xl bg-card transition-colors duration-300 hover:bg-secondary",
        className,
      )}
    >
      <CarPhoto
        car={car}
        eager={eager}
        className={large ? "aspect-4/3 lg:aspect-auto lg:min-h-0 lg:flex-1" : "aspect-3/2"}
        imgClassName="transition-transform duration-700 ease-drive group-hover/card:scale-[1.045]"
      />
      <div className={cn("flex flex-col gap-4 p-5", large && "lg:p-7", !large && "flex-1")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground" dir="ltr">
              <span className="badge-type block text-right">{car.model_en}</span>
            </p>
            <h3 className={cn("mt-1 font-bold", large ? "text-2xl lg:text-3xl" : "text-lg")}>
              <Link
                to="/cars/$slug"
                params={{ slug: car.slug }}
                className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
              >
                {title}
              </Link>
            </h3>
            <p className="mt-1 truncate text-sm text-silver">
              {[
                car.trim_name,
                car.transmission && !car.trim_name.includes(TRANSMISSIONS[car.transmission] ?? "-")
                  ? TRANSMISSIONS[car.transmission]
                  : null,
                car.brand_fa,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="relative z-10 -me-3 -mt-2 flex shrink-0">
            <FavoriteButton slug={car.slug} title={title} />
            <CompareButton slug={car.slug} title={title} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {years
            ? `تولید ${years}${car.production_year_from || car.production_year_to ? ` (${CALENDAR_LABEL[car.calendar]})` : ""}`
            : "سال تولید ثبت نشده"}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 border-t pt-4">
          <CardPrice car={car} />
          <span
            aria-hidden="true"
            className="flex shrink-0 items-center gap-1.5 text-sm text-silver transition-colors group-hover/card:text-primary"
          >
            جزئیات
            <ArrowLeft className="size-4 transition-transform duration-300 group-hover/card:-translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}

export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl bg-card">
          <div className="skeleton-sweep aspect-3/2" />
          <div className="space-y-3 p-5">
            <div className="skeleton-sweep h-5 w-2/3 rounded" />
            <div className="skeleton-sweep h-4 w-1/3 rounded" />
            <div className="skeleton-sweep h-7 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
