import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { catalogQuery } from "@/lib/catalog-query";
import { shortToman } from "@/lib/format";
import { filterCars, sortCars } from "@/lib/search";
import { CarPhoto, carTitle } from "./car-photo";

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { data, isPending, isError } = useQuery({ ...catalogQuery, enabled: open });
  const hits = useMemo(
    () => (data ? sortCars(filterCars(data.cars, { q }), "popular").slice(0, 7) : []),
    [data, q],
  );
  const go = (slug?: string) => {
    onOpenChange(false);
    if (slug) void navigate({ to: "/cars/$slug", params: { slug } });
    else void navigate({ to: "/cars", search: q.trim() ? { q: q.trim() } : {} });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        className="top-[8vh] max-h-[84vh] translate-y-0 gap-0 overflow-hidden rounded-xl bg-popover p-0 sm:max-w-2xl"
      >
        <DialogTitle className="sr-only">جست‌وجوی خودرو</DialogTitle>
        <DialogDescription className="sr-only">
          نام، برند، تیپ، کد موتور یا سال را به فارسی یا انگلیسی بنویسید.
        </DialogDescription>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
          className="flex items-center gap-3 border-b px-5"
        >
          <Search className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="جست‌وجو"
            placeholder="مثلاً شاهین، Corolla یا TU5P"
            className="h-16 w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
          />
        </form>
        <div className="overflow-y-auto p-2" aria-live="polite">
          {isPending ? (
            <p className="p-5 text-sm text-muted-foreground">در حال آماده‌سازی فهرست…</p>
          ) : isError ? (
            <p className="p-5 text-sm text-rise">فهرست خودروها دریافت نشد. دوباره باز کنید.</p>
          ) : hits.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">
              خودرویی با این عبارت نداریم. نام کوتاه‌تر یا فقط برند را امتحان کنید.
            </p>
          ) : (
            <ul>
              {hits.map((c) => (
                <li key={c.slug}>
                  <button
                    type="button"
                    onClick={() => go(c.slug)}
                    className="grid w-full grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-4 rounded-lg p-2 text-start hover:bg-accent"
                  >
                    <CarPhoto
                      car={c}
                      className="aspect-3/2 rounded-md [&_span]:text-[0px]"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        {carTitle(c)} {c.trim_name}
                      </span>
                      <span className="badge-type block truncate text-right text-xs text-muted-foreground" dir="ltr">
                        {c.model_en}
                        {c.engine_code ? ` · ${c.engine_code}` : ""}
                      </span>
                    </span>
                    <span className="ps-2 text-sm text-silver">
                      {c.price?.market ? shortToman(c.price.market) : "—"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
