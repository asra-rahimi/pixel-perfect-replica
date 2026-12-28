import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { listingYear, mileageText, NoPhoto, useBrandNames } from "@/components/listing-bits";
import { EmptyState, PageHead } from "@/components/page-head";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { fa, timeAgo, toman } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { LISTING_STATUS } from "@/lib/labels";
import { deleteListing, getMyListings } from "@/lib/listings.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/my-listings")({
  head: () => pageHead("آگهی‌های من", "آگهی‌ها و پیام‌های خریداران."),
  component: Mine,
});

function Mine() {
  const { user } = Route.useRouteContext();
  const load = useServerFn(getMyListings);
  const remove = useServerFn(deleteListing);
  const queryClient = useQueryClient();
  const { nameOf } = useBrandNames();
  const q = useQuery({ queryKey: ["me", "listings", user.id], queryFn: () => load() });
  const del = useMutation({
    mutationFn: remove,
    onSuccess: () => { toast("آگهی حذف شد"); void queryClient.invalidateQueries({ queryKey: ["me", "listings"] }); void queryClient.invalidateQueries({ queryKey: ["listings"] }); },
    onError: () => toast.error("حذف نشد. دوباره تلاش کنید."),
  });
  return (
    <>
      <PageHead title="آگهی‌های من" lead="با هر ویرایش، آگهی دوباره بررسی و سپس منتشر می‌شود."><Button asChild size="lg"><Link to="/sell">آگهی تازه</Link></Button></PageHead>
      <div className="wrap">
        {q.isPending ? <p className="text-muted-foreground">در حال دریافت…</p> : q.isError ? <Button variant="outline" onClick={() => void q.refetch()}>دریافت نشد؛ تلاش دوباره</Button> : !q.data.length ? (
          <EmptyState title="هنوز آگهی ندارید" text="عکس و مشخصات خودرو را بفرستید تا پس از بررسی منتشر شود."><Button asChild><Link to="/sell">ثبت آگهی</Link></Button></EmptyState>
        ) : (
          <ul className="border-t">
            {q.data.map((l) => (
              <li key={l.id} className="grid gap-5 border-b py-6 md:grid-cols-[12rem_minmax(0,1fr)_auto]">
                <div className="aspect-3/2 overflow-hidden rounded-lg bg-muted">{l.photos[0] ? <img src={l.photos[0].url} alt="" className="size-full object-cover" /> : <NoPhoto />}</div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold">{l.status === "active" ? <Link to="/listings/$id" params={{ id: l.id }} className="hover:text-primary">{nameOf(l.brand_id)} {l.model}</Link> : `${nameOf(l.brand_id)} ${l.model}`}</h2>
                  <p className="text-sm text-silver">{listingYear(l)} · {mileageText(l.mileage)} · {toman(l.price)}</p>
                  <p className={cn("mt-2 text-sm", l.status === "active" ? "text-fall" : l.status === "rejected" ? "text-rise" : "text-warning")}>{LISTING_STATUS[l.status]}{l.rejection_reason && `: ${l.rejection_reason}`}</p>
                  {l.messages.length > 0 && (
                    <details className="mt-4">
                      <summary className="cursor-pointer font-semibold">{fa(l.messages.length)} پیام از خریداران</summary>
                      <ul className="mt-3 space-y-4">{l.messages.map((m) => <li key={m.id} className="rounded-lg bg-card p-4 text-sm"><p className="flex flex-wrap justify-between gap-2"><b>{m.full_name}</b><a href={`tel:${m.phone}`} className="text-primary" dir="ltr">{fa(m.phone)}</a></p><p className="mt-2 whitespace-pre-line text-silver">{m.message}</p><p className="mt-2 text-xs text-muted-foreground">{timeAgo(m.created_at)}</p></li>)}</ul>
                    </details>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm"><Link to="/sell" search={{ id: l.id }}><Pencil /> ویرایش</Link></Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`حذف آگهی ${l.model}`}><Trash2 /></Button></AlertDialogTrigger>
                    <AlertDialogContent dir="rtl" className="bg-popover">
                      <AlertDialogHeader><AlertDialogTitle className="text-start">این آگهی حذف شود؟</AlertDialogTitle><AlertDialogDescription className="text-start">آگهی، عکس‌ها و پیام‌هایش برای همیشه پاک می‌شوند.</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter className="gap-2"><AlertDialogCancel>نه، بماند</AlertDialogCancel><AlertDialogAction onClick={() => del.mutate({ data: { id: l.id } })}>حذف آگهی</AlertDialogAction></AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
