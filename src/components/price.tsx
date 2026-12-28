import { ArrowDown, ArrowUp } from "lucide-react";
import type { Car } from "@/lib/catalog-types";
import { daysSince, faDateTime, faShortDate, percent, shortToman } from "@/lib/format";
import { cn } from "@/lib/utils";

export const STALE_DAYS = 14;

export function Change({ now, before }: { now: number; before: number | null }) {
  if (!before || before === now)
    return <span className="text-xs text-muted-foreground">بدون تغییر</span>;
  const up = now > before;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <span
      className={cn("inline-flex items-center gap-1 text-xs", up ? "text-rise" : "text-fall")}
    >
      <Icon className="size-3" aria-hidden="true" />
      <span className="sr-only">{up ? "افزایش" : "کاهش"}</span>
      {percent(((now - before) / before) * 100)}
    </span>
  );
}

/** Market price with the date it was observed, or a plain "not recorded". Never an estimate. */
export function CardPrice({ car }: { car: Car }) {
  const p = car.price;
  const value = p?.market ?? p?.factory;
  const at = p?.market ? p.marketAt : p?.factoryAt;
  const hasTime = p?.market ? p.marketHasTime : (p?.factoryHasTime ?? false);
  if (!p || !value || !at)
    return (
      <div>
        <p className="text-base font-semibold text-silver">قیمت ثبت نشده</p>
        <p className="mt-0.5 text-xs text-muted-foreground">منبع معتبری برای این تیپ نداریم</p>
      </div>
    );
  const old = daysSince(at) > STALE_DAYS;
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xl font-bold">{shortToman(value)}</span>
        <span className="text-xs text-muted-foreground">
          تومان{p.market ? "" : " · قیمت کارخانه"}
        </span>
        {p.market && <Change now={p.market} before={p.previousMarket} />}
      </p>
      <p
        className={cn("mt-0.5 text-xs", old ? "text-warning" : "text-muted-foreground")}
        title={faDateTime(at, hasTime)}
      >
        {old ? "قدیمی، ثبت " : "به‌روز "}
        {faShortDate(at)}
      </p>
    </div>
  );
}
