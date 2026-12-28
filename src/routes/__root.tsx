import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AccountSync } from "@/components/account-sync";
import { CompareTray } from "@/components/compare-tray";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="wrap flex min-h-[60vh] flex-col items-start justify-center gap-5 py-24">
      <h1 className="text-4xl font-bold sm:text-5xl">این مسیر به جایی نمی‌رسد</h1>
      <p className="max-w-md text-muted-foreground">
        صفحه‌ای که دنبالش بودید وجود ندارد یا جابه‌جا شده است.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/cars">دیدن خودروها</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/">صفحهٔ اصلی</Link>
        </Button>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="wrap flex min-h-[60vh] flex-col items-start justify-center gap-5 py-24">
      <h1 className="text-3xl font-bold sm:text-4xl">این صفحه باز نشد</h1>
      <p className="max-w-md text-muted-foreground">
        دریافت اطلاعات با مشکل روبه‌رو شد. اتصال اینترنت را بررسی و دوباره تلاش کنید.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          تلاش دوباره
        </Button>
        <Button asChild variant="outline">
          <a href="/">صفحهٔ اصلی</a>
        </Button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AutoTech | خودرو، قیمت روز و مقایسه" },
      { name: "description", content: "مشخصات فنی، قیمت روز با منبع و مقایسهٔ خودروهای بازار ایران." },
      { name: "theme-color", content: "#080B12" },
      { property: "og:title", content: "AutoTech | خودرو، قیمت روز و مقایسه" },
      { property: "og:description", content: "مشخصات فنی، قیمت روز با منبع و مقایسهٔ خودروهای بازار ایران." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:site_name", content: "AutoTech" },
      { property: "og:locale", content: "fa_IR" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      {
        rel: "preload",
        href: "/vazirmatn.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,400..700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries({ queryKey: ["me"] });
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <SiteFooter />
      <CompareTray />
      <AccountSync />
      <Toaster dir="rtl" theme="dark" position="bottom-left" />
    </QueryClientProvider>
  );
}
