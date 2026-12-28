import { Heart, Scale, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  addToCart,
  getState,
  MAX_COMPARE,
  MAX_QTY,
  setState,
  toggle,
  useUserState,
  type UserState,
} from "@/lib/store";
import { fa } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Applies a change and says so when the browser refuses to keep it. */
export function commit(next: (s: UserState) => UserState): boolean {
  const ok = setState(next);
  if (!ok) toast.error("مرورگر اجازهٔ ذخیره نداد؛ با بستن صفحه این تغییر از بین می‌رود.");
  return ok;
}

export function toggleFavorite(slug: string) {
  const had = getState().favorites.includes(slug);
  if (commit((s) => ({ ...s, favorites: toggle(s.favorites, slug) })))
    toast(had ? "از علاقه‌مندی‌ها حذف شد" : "به علاقه‌مندی‌ها اضافه شد");
}
export function toggleCompare(slug: string) {
  const { compare } = getState();
  if (!compare.includes(slug) && compare.length >= MAX_COMPARE) {
    toast.error(`حداکثر ${fa(MAX_COMPARE)} خودرو را می‌توان هم‌زمان مقایسه کرد.`);
    return;
  }
  commit((s) => ({ ...s, compare: toggle(s.compare, slug) }));
}
export function putInCart(slug: string, title: string) {
  if ((getState().cart.find((i) => i.slug === slug)?.qty ?? 0) >= MAX_QTY) {
    toast.error(`از هر خودرو حداکثر ${fa(MAX_QTY)} دستگاه قابل ثبت است.`);
    return;
  }
  if (commit((s) => addToCart(s, slug))) toast.success(`${title} به سبد اضافه شد`);
}

export function FavoriteButton({ slug, title }: { slug: string; title: string }) {
  const on = useUserState((s) => s.favorites).includes(slug);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={on}
      aria-label={`${on ? "حذف از" : "افزودن به"} علاقه‌مندی‌ها: ${title}`}
      onClick={() => toggleFavorite(slug)}
    >
      <Heart className={cn("size-5!", on && "fill-primary text-primary")} />
    </Button>
  );
}
export function CompareButton({ slug, title }: { slug: string; title: string }) {
  const on = useUserState((s) => s.compare).includes(slug);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={on}
      aria-label={`${on ? "حذف از" : "افزودن به"} مقایسه: ${title}`}
      onClick={() => toggleCompare(slug)}
    >
      <Scale className={cn("size-5!", on && "text-primary")} />
    </Button>
  );
}
export function CartButton({ slug, title }: { slug: string; title: string }) {
  return (
    <Button size="lg" className="w-full" onClick={() => putInCart(slug, title)}>
      <ShoppingBag />
      افزودن به سبد
    </Button>
  );
}
