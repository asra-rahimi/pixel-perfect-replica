import { useEffect } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { clean, EMPTY, getState, merge, SCHEMA_VERSION, setState, subscribeState } from "@/lib/store";

const OWNER = "autotech.synced";
/** Present while this browser holds changes the account does not have yet. */
const DIRTY = "autotech.unsaved";
const flag = (key: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, v);
  } catch {
    /* storage unavailable */
  }
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

async function push(id: string): Promise<boolean> {
  const sent = getState();
  const { error } = await supabase.from("user_data").upsert({
    user_id: id,
    schema_version: SCHEMA_VERSION,
    data: sent as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  });
  if (!error && sent === getState()) flag(DIRTY, null);
  return !error;
}

/** Saves what is left, signs out, and leaves nothing personal in a shared browser. */
export async function signOutAndClear(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (id && !(await push(id))) return false;
  await supabase.auth.signOut();
  setState(EMPTY);
  flag(OWNER, null);
  flag(DIRTY, null);
  return true;
}

/** Keeps a signed-in person's cart, favourites, garage and reminders in their account. */
export function AccountSync() {
  const { user } = useSession();
  const id = user?.id;
  useEffect(() => {
    if (!id) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let warned = false;
    const save = async () => {
      if ((await push(id)) || warned || !live) return;
      warned = true;
      toast.error("همگام‌سازی حساب انجام نشد؛ تغییرات فعلاً فقط در همین دستگاه است.");
    };
    const known = read(OWNER) === id;
    let changed = false;
    const stop = subscribeState(() => {
      changed = true;
      flag(DIRTY, "1");
      if (!loaded) return;
      clearTimeout(timer);
      timer = setTimeout(() => void save(), 700);
    });
    let loaded = false;
    void (async () => {
      const { data, error } = await supabase.from("user_data").select("data").eq("user_id", id).maybeSingle();
      if (!live || error) return;
      const account = data ? clean(data.data) : null;
      // This browser leads only when it already belongs to the account and has unsaved changes.
      const ours = known && (changed || read(DIRTY) !== null);
      if (account && !ours) setState(known ? account : merge(getState(), account));
      flag(OWNER, id);
      loaded = true;
      if (ours || !known || !account) await save();
      else flag(DIRTY, null);
    })();
    return () => {
      live = false;
      stop();
      clearTimeout(timer);
    };
  }, [id]);
  return null;
}
