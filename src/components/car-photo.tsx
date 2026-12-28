import type { Car, CarImage } from "@/lib/catalog-types";
import { cn } from "@/lib/utils";

/** Iranian makers' models go by their own name (تارا); others need the brand (تویوتا کرولا). */
export const carTitle = (c: Pick<Car, "brand_fa" | "model_fa">) =>
  c.model_fa.startsWith(c.brand_fa) || c.brand_fa === "ایران‌خودرو" || c.brand_fa === "سایپا"
    ? c.model_fa
    : `${c.brand_fa} ${c.model_fa}`;

export function CarPhoto({
  car,
  image = car.image,
  eager = false,
  className,
  imgClassName,
}: {
  car: Pick<Car, "brand_fa" | "model_fa" | "model_en" | "image">;
  image?: CarImage | null;
  eager?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {image ? (
        <img
          src={image.url}
          alt={`${carTitle(car)}، ${car.model_en}`}
          width={image.w}
          height={image.h}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          className={cn("size-full object-cover", imgClassName)}
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 bg-linear-to-b from-accent to-card p-6 text-center">
          <span className="badge-type text-2xl text-silver sm:text-3xl" dir="ltr">
            {car.model_en}
          </span>
          <span className="text-xs text-muted-foreground">
            عکس تأییدشده‌ای از این مدل نداریم
          </span>
        </div>
      )}
    </div>
  );
}
