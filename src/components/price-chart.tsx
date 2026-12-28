import { useId, useState } from "react";
import type { PricePoint } from "@/lib/catalog-types";
import { faDateTime, faShortDate, shortToman, toman } from "@/lib/format";

const W = 760;
const H = 280;
const P = { t: 24, r: 16, b: 34, l: 92 };

/** Only real observations are drawn; the line joins them and invents nothing in between. */
export function PriceChart({ points }: { points: PricePoint[] }) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const data = points.flatMap((p) =>
    p.market_price ? [{ ...p, v: p.market_price, t: new Date(p.observed_at).getTime() }] : [],
  );
  const first = data[0];
  const last = data[data.length - 1];
  if (!first || !last || data.length < 2)
    return (
      <p className="text-muted-foreground">
        {first
          ? "فقط یک قیمت بازار برای این تیپ ثبت شده است؛ نمودار پس از ثبت قیمت دوم نمایش داده می‌شود."
          : "هنوز قیمتی از بازار برای این تیپ ثبت نشده است."}
      </p>
    );
  const vs = data.map((d) => d.v);
  const pad = (Math.max(...vs) - Math.min(...vs)) * 0.2 || Math.max(...vs) * 0.02;
  const lo = Math.min(...vs) - pad;
  const hi = Math.max(...vs) + pad;
  const x = (t: number) => P.l + ((t - first.t) / (last.t - first.t || 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(d.t).toFixed(1)} ${y(d.v).toFixed(1)}`).join("");
  const shown = data[active ?? data.length - 1] ?? last;
  return (
    <figure>
      <figcaption className="mb-4 min-h-14" aria-live="polite">
        <span className="block text-xl font-bold">{toman(shown.v)}</span>
        <span className="text-sm text-muted-foreground">
          {faDateTime(shown.observed_at, shown.has_time)} · {shown.source_name}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        direction="ltr"
        role="img"
        aria-label={`روند قیمت بازار از ${shortToman(first.v)} تا ${shortToman(last.v)} تومان، ${data.length} ثبت`}
        onPointerLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" stopOpacity=".22" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((k) => {
          const v = lo + (hi - lo) * k;
          return (
            <g key={k}>
              <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="stroke-border" />
              <text x={P.l - 10} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-[13px]">
                {shortToman(Math.round(v / 1e6) * 1e6)}
              </text>
            </g>
          );
        })}
        <path d={`${line}L${x(last.t)} ${H - P.b}L${x(first.t)} ${H - P.b}Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" className="stroke-primary" strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={d.id} onPointerEnter={() => setActive(i)} onClick={() => setActive(i)}>
            <circle cx={x(d.t)} cy={y(d.v)} r="18" fill="transparent" />
            <circle
              cx={x(d.t)}
              cy={y(d.v)}
              r={d === shown ? 6 : 4}
              className="fill-background stroke-primary"
              strokeWidth="2.5"
            />
          </g>
        ))}
        <text x={P.l} y={H - 8} className="fill-muted-foreground text-[13px]">
          {faShortDate(first.observed_at)}
        </text>
        <text x={W - P.r} y={H - 8} textAnchor="end" className="fill-muted-foreground text-[13px]">
          {faShortDate(last.observed_at)}
        </text>
      </svg>
    </figure>
  );
}
