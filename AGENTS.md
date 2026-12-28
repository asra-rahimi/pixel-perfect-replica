<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project decisions

- Catalogue seed comes from `data/*.txt` through `data/build.py`; figures are kept only when the cited source text contains them, because nothing here may be guessed.
- One `cars` row is one trim and carries its own photo, text and engine data, so a card can never mix two cars.
- Prices enter only through `recordPrices` in `src/lib/prices.server.ts` (admin form and `/api/public/prices/ingest`), so every price has a source and a time.
- Visitor data goes through `src/lib/store.ts`: change its shape by raising `SCHEMA_VERSION` and adding a migration step, so saved carts and garages survive.
- Purchase, contact and moderation writes run in server functions; totals are recomputed on the server because browser values are untrusted.
