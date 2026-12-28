import { getRequestHeader } from "@tanstack/react-start/server";
import { publicDb } from "./catalog.server";

export async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

/** The caller's id when they are signed in; guests may send requests too. */
export async function optionalUserId(): Promise<string | null> {
  const token = getRequestHeader("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || token.split(".").length !== 3) return null;
  const { data } = await publicDb().auth.getUser(token);
  return data.user?.id ?? null;
}

export async function emailOwner(subject: string, text: string, key: string) {
  const { notifyOwner } = await import("@lovable.dev/email-js");
  await notifyOwner(
    { subject, text },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: key },
  );
}

/** 23505: this submission id is already stored, so a retry is a success. */
export const isRepeat = (e: { code?: string } | null) => e?.code === "23505";
