import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSession } from "@/hooks/use-session";
import { fa } from "@/lib/format";
import { useUserState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { SearchDialog } from "./search-dialog";

export const NAV = [
  { to: "/", label: "خانه" },
  { to: "/cars", label: "خودروها" },
  { to: "/brands", label: "برندها" },
  { to: "/compare", label: "مقایسه" },
  { to: "/prices", label: "قیمت روز" },
  { to: "/listings", label: "آگهی‌ها" },
  { to: "/guide", label: "راهنما" },
  { to: "/about", label: "درباره ما" },
] as const;

function Count({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -top-0.5 -left-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-bold text-primary-foreground">
      {fa(n)}
    </span>
  );
}

export function SiteHeader() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const favorites = useUserState((s) => s.favorites).length;
  const cart = useUserState((s) => s.cart).reduce((n, i) => n + i.qty, 0);
  const { user } = useSession();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300",
        solid ? "bg-background/95 backdrop-blur-sm" : "border-transparent bg-background/0",
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:right-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        پرش به محتوا
      </a>
      <div
        className={cn(
          "wrap flex items-center gap-4 transition-[height] duration-300",
          solid ? "h-16" : "h-18 lg:h-20",
        )}
      >
        <Link to="/" aria-label="AutoTech، صفحهٔ اصلی" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="منوی اصلی" className="mx-auto hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-2">
            {NAV.map((n) => {
              const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
              return (
                <li key={n.to}>
                  <Link
                    to={n.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative block px-2.5 py-2 text-sm transition-colors after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:origin-right after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:text-foreground hover:after:scale-x-100 xl:px-3 xl:after:inset-x-3",
                      active ? "text-foreground after:scale-x-100" : "text-silver",
                    )}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ms-auto flex items-center lg:ms-0">
          <Button variant="ghost" size="icon" aria-label="جست‌وجو" onClick={() => setSearch(true)}>
            <Search className="size-5!" />
          </Button>
          <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
            <Link
              to="/favorites"
              aria-label={`علاقه‌مندی‌ها، ${fa(favorites)} خودرو`}
              className="relative"
            >
              <Heart className="size-5!" />
              <Count n={favorites} />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <Link to="/cart" aria-label={`سبد خرید، ${fa(cart)} دستگاه`} className="relative">
              <ShoppingBag className="size-5!" />
              <Count n={cart} />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
            <Link
              to={user ? "/account" : "/auth"}
              aria-label={user ? "حساب من" : "ورود یا ثبت‌نام"}
              className="relative"
            >
              <UserRound className="size-5!" />
              {user && (
                <span className="absolute top-2 left-2 size-2 rounded-full bg-primary" aria-hidden="true" />
              )}
            </Link>
          </Button>
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="باز کردن منو" className="lg:hidden">
                <Menu className="size-6!" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              dir="rtl"
              className="flex w-[86vw] max-w-sm flex-col gap-0 overflow-y-auto border-none bg-card p-0"
            >
              <SheetTitle className="px-6 pt-6">
                <Logo />
              </SheetTitle>
              <SheetDescription className="sr-only">منوی AutoTech</SheetDescription>
              <nav aria-label="منوی موبایل" className="flex-1 px-6 py-8">
                <ul>
                  {NAV.map((n) => (
                    <li key={n.to} className="border-b">
                      <Link
                        to={n.to}
                        onClick={() => setMenu(false)}
                        activeOptions={{ exact: n.to === "/" }}
                        activeProps={{ className: "text-primary" }}
                        className="block py-3.5 text-xl font-semibold"
                      >
                        {n.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="grid grid-cols-2 gap-3 border-t p-6">
                <Button asChild variant="outline" onClick={() => setMenu(false)}>
                  <Link to="/favorites">علاقه‌مندی‌ها</Link>
                </Button>
                <Button asChild variant="outline" onClick={() => setMenu(false)}>
                  <Link to="/garage">گاراژ من</Link>
                </Button>
                <Button asChild className="col-span-2" onClick={() => setMenu(false)}>
                  <Link to={user ? "/account" : "/auth"}>{user ? "حساب من" : "ورود یا ثبت‌نام"}</Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <SearchDialog open={search} onOpenChange={setSearch} />
    </header>
  );
}
