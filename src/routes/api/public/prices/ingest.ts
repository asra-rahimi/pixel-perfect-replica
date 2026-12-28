import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "crypto";
import { z } from "zod";
import { priceEntrySchema, recordPrices } from "@/lib/prices.server";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Connection point for a licensed price service. Caller proves itself with PRICE_INGEST_TOKEN. */
export const Route = createFileRoute("/api/public/prices/ingest")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env["PRICE_INGEST_TOKEN"];
        const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
        if (!expected || !timingSafeEqual(digest(given), digest(expected)))
          return Response.json({ error: "unauthorized" }, { status: 401 });
        const body = z
          .object({ prices: z.array(priceEntrySchema).min(1).max(500) })
          .safeParse(await request.json().catch(() => null));
        if (!body.success)
          return Response.json(
            { error: "invalid", issues: body.error.issues.slice(0, 10) },
            { status: 400 },
          );
        try {
          return Response.json(await recordPrices(body.data.prices));
        } catch (e) {
          console.error("price ingest failed", e);
          return Response.json({ error: "storage_failed" }, { status: 500 });
        }
      },
    },
  },
});
