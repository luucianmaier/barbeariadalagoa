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

## Project rules
- Shop identity (name, address, phone, map, photo URLs) is read from `public.shops` through the `shop_for_host` RPC (`loadShopIdentity` / `getShopIdentity`, shared client query in `src/lib/shop-queries.ts`), resolved from the request host; `src/lib/shop.ts` is a development fallback and holds the bundled barber photos only. Why: one app serves several shops, each on its own domain.
- All slot/time math lives in `src/lib/schedule.ts` (pure, tested in `src/test/schedule.test.ts`) using the shop's fixed UTC offset. Why: the same rules run for availability and for booking validation.
- Public bookings are inserted only by `createBooking` (server function, service client) after recomputing free slots; visitors have no direct table access to `appointments`. Why: customer data stays private and conflicts are rejected server-side (plus a DB exclusion constraint).
- Public availability reads occupied intervals through the `busy_intervals` SQL function, never the tables. Why: it exposes no customer data.
- Panel access is granted by `claim_owner()` from the `panel_owner_emails` allowlist into `user_roles`; never by first-come or client checks. Why: only the owner's e-mail may manage the schedule.
- `appointments` and `time_blocks` keep `external_calendar_event_id` (and `barbers.external_calendar_id`) for a future calendar sync; the app database stays the source of truth.
- The owner is told about each booking by `notifyOwner` inside `createBooking`, after the insert and keyed by the appointment id; the call is wrapped in try/catch and its result or failure never changes the visitor's answer. Why: a booking must be kept even when the e-mail is not sent.
- AI summaries of appointments are written by `summarizeDay` (owner-only server function, `src/lib/panel.functions.ts`) into `appointments.ai_summary`, never during `createBooking`, and the model receives no customer data. Why: the visitor must not wait on the model and customer data stays private.
