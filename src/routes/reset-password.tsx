import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { authMessage } from "@/lib/auth-text";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("رمز عبور تازه", "تعیین رمز عبور تازه برای حساب AutoTech."),
  component: Reset,
});

function Reset() {
  const { user, ready } = useSession();
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    if (password.length < 8) return setError("رمز باید دست‌کم ۸ نویسه باشد.");
    setBusy(true);
    const { error: failed } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failed) return setError(authMessage(failed));
    toast.success("رمز تازه ذخیره شد");
    await navigate({ to: "/account" });
  };
  return (
    <div className="wrap min-h-[60vh] max-w-md! py-24">
      <h1 className="mb-7 text-3xl font-bold">رمز عبور تازه</h1>
      {ready && !user ? (
        <div className="space-y-5">
          <p className="text-silver">این پیوند منقضی شده یا قبلاً استفاده شده است. از صفحهٔ ورود پیوند تازه بگیرید.</p>
          <Button asChild><Link to="/auth">صفحهٔ ورود</Link></Button>
        </div>
      ) : (
        <form noValidate onSubmit={(e) => void save(e)} className="space-y-5">
          <Field label="رمز تازه" error={error}>{(p) => <Input {...p} name="password" type="password" dir="ltr" autoComplete="new-password" className="h-11" />}</Field>
          <Button type="submit" size="lg" className="w-full" disabled={busy || !ready}>{busy ? "در حال ذخیره…" : "ذخیره"}</Button>
        </form>
      )}
    </div>
  );
}
