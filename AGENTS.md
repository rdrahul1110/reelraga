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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All Reel and plan data lives in the typed mock layer `src/data/mockData.ts` (shapes mirror future `videos` / `niche_plans` tables); no AI calls or server functions, per the product brief.
- Matching, ranking, stage tiers and plan building are pure functions in `src/lib/discovery.ts`, covered by `src/test/discovery.test.ts` — screens only render their output.
- User state (niche, benchmark, hook/twist picks, saved items) persists in localStorage via `src/lib/store.ts` (`useSyncExternalStore`, server snapshot = defaults) to avoid hydration mismatches.
- The app is a 430px phone column rendered in `__root.tsx` with a fixed bottom tab bar; page CTAs use `BottomDock` so they sit above it.
- Sticky page sub-bars go inside `AppHeader` children, never as a second sticky element with a hard-coded top offset.
- Feed filter and Saved segment state live in URL search params (`?sort=`, `?tab=`).
- Creator prefs (voice, instrument, language, goal, artists, onboarding flags) live in a separate store `src/lib/prefs.ts` under localStorage key `swarpulse_user_prefs`, named by the brief; flow gating uses its pure `nextStep()`.
- Feed demand signals go through `src/lib/demandLog.ts`: rows queue in localStorage and are sent only when a sender is plugged in via `setDemandSender` — the user chose on-device only for now.
- Song cap and pattern clusters are pure `capSongRepeats` / `clusterFeed` in `discovery.ts`, applied after ranking; tests in `src/test/creator-prefs.test.ts`.
