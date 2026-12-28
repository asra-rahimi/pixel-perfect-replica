import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-session";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { authMessage } from "@/lib/auth-text";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("ورود و ثبت‌نام", "ورود به حساب AutoTech."),
  component: Auth,
});

type Mode = "in" | "up" | "forgot";
const COPY: Record<Mode, { title: string; button: string }> = {
  in: { title: "ورود به حساب", button: "ورود" },
  up: { title: "ساخت حساب", button: "ساخت حساب" },
  forgot: { title: "بازیابی رمز عبور", button: "فرستادن پیوند" },
};

function GoogleMark() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]!">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function Auth() {
  const navigate = useNavigate();
  const { user } = useSession();
  const [mode, setMode] = useState<Mode>("in");
  const [busy, setBusy] = useState(false);
  const [mailed, setMailed] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (user) void navigate({ to: "/account", replace: true });
  }, [user, navigate]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const full_name = String(f.get("name") ?? "").trim();
    const err: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) err["email"] = "ایمیل را درست بنویسید.";
    if (mode === "up" && full_name.length < 3) err["name"] = "نام خود را بنویسید.";
    if (mode === "up" && password.length < 8) err["password"] = "رمز باید دست‌کم ۸ نویسه باشد.";
    if (mode === "in" && !password) err["password"] = "رمز عبور را بنویسید.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    const result =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : mode === "up"
          ? await supabase.auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo: window.location.origin } })
          : await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (result.error) return setErrors({ form: authMessage(result.error) });
    if (mode !== "in" && !("session" in result.data && result.data.session)) setMailed(email);
  };
  const social = async (provider: "google" | "lovable") => {
    const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (r.error) toast.error("ورود انجام نشد. دوباره تلاش کنید.");
  };
  const change = (m: Mode) => { setMode(m); setErrors({}); setMailed(""); };

  return (
    <div className="wrap grid min-h-[75vh] items-center gap-14 py-14 lg:grid-cols-2">
      <div className="hidden max-w-md lg:block">
        <p className="text-4xl leading-snug font-bold">خودروهایی که می‌پسندید، گاراژ و یادآورهایتان در همهٔ دستگاه‌ها.</p>
        <p className="mt-5 text-muted-foreground">برای دیدن خودروها، قیمت‌ها و مقایسه نیازی به حساب نیست.</p>
      </div>
      <div className="mx-auto w-full max-w-md">
        {mailed ? (
          <div role="status" className="space-y-4">
            <h1 className="text-3xl font-bold">ایمیلتان را ببینید</h1>
            <p className="text-silver">پیوند {mode === "up" ? "تأیید حساب" : "تعیین رمز تازه"} به <bdi>{mailed}</bdi> فرستاده شد. اگر نرسید، پوشهٔ هرزنامه را هم ببینید.</p>
            <Button variant="outline" onClick={() => change("in")}>برگشت به ورود</Button>
          </div>
        ) : (
          <>
            <h1 className="mb-7 text-3xl font-bold">{COPY[mode].title}</h1>
            {mode !== "forgot" && (
              <>
                <div className="grid gap-3">
                  <Button type="button" variant="outline" size="lg" className="w-full gap-2.5 border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] hover:bg-[#1f1f20] hover:text-[#E3E3E3]" onClick={() => void social("google")}><GoogleMark /> ادامه با Google</Button>
                  <Button type="button" variant="outline" size="lg" className="w-full gap-2.5 text-sm font-medium" onClick={() => void social("lovable")}><LovableMark className="size-[18px]!" /> ادامه با Lovable</Button>
                </div>
                <p className="my-6 flex items-center gap-4 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">یا با ایمیل</p>
              </>
            )}
            <form noValidate onSubmit={(e) => void submit(e)} className="space-y-5">
              {mode === "up" && <Field label="نام و نام خانوادگی" error={errors["name"]}>{(p) => <Input {...p} name="name" autoComplete="name" className="h-11" />}</Field>}
              <Field label="ایمیل" error={errors["email"]}>{(p) => <Input {...p} name="email" type="email" dir="ltr" autoComplete="email" className="h-11" />}</Field>
              {mode !== "forgot" && <Field label="رمز عبور" error={errors["password"]}>{(p) => <Input {...p} name="password" type="password" dir="ltr" autoComplete={mode === "up" ? "new-password" : "current-password"} className="h-11" />}</Field>}
              {errors["form"] && <p role="alert" className="text-sm text-rise">{errors["form"]}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "لطفاً صبر کنید…" : COPY[mode].button}</Button>
            </form>
            <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
              <Button variant="link" className="px-0" onClick={() => change(mode === "in" ? "up" : "in")}>{mode === "in" ? "حساب ندارید؟ بسازید" : "حساب دارید؟ وارد شوید"}</Button>
              {mode === "in" && <Button variant="link" className="px-0 text-muted-foreground" onClick={() => change("forgot")}>رمز را فراموش کرده‌ام</Button>}
            </div>
            <Link to="/" className="sr-only">صفحهٔ اصلی</Link>
          </>
        )}
      </div>
    </div>
  );
}
