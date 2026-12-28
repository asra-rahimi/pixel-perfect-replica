import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

type Session = { user: User | null; ready: boolean };
const initial: Session = { user: null, ready: false };
let current = initial;
let started = false;
const listeners = new Set<() => void>();

function subscribe(l: () => void) {
  listeners.add(l);
  if (!started) {
    started = true;
    // One subscription for the whole app; fires INITIAL_SESSION straight away.
    supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      if (current.ready && current.user?.id === user?.id) return;
      current = { user, ready: true };
      listeners.forEach((f) => f());
    });
  }
  return () => void listeners.delete(l);
}

export const useSession = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => initial,
  );
