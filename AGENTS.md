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
- Start with `docs/HANDOVER.md` (current state, next steps, how to ship); the background is in `docs/PROJECT_CONTEXT.md`. Every change also updates these documents in the same push, with a line in the handover's change log, database and server changes included: two AI agents work here and rely on them.
- Rahul owns the product. Show visible changes before pushing, push to `main` only after Rahul's yes, and never publish: Rahul clicks Publish in Lovable.
- The database and edge functions are in Rahul's own Supabase project, not in Lovable and not in this repository. Changes there reach visitors at once.
- This repository is public: no keys, private links, test codes, emails or testers' names.
- Never edit or commit `src/routeTree.gen.ts`; a build changes it, so restore it and stage files by name.
- The homepage shows only features the app has, no Reels of Rahul, friends or testers, and never the same Reel in two sections.
- All Reel, lane and plan data comes live from the user's own Supabase project through RPCs in `src/lib/api.ts` (client in `src/lib/supabase.ts`); never enable Lovable Cloud, create tables or add mock data — the user owns that database.
- Data is fetched in the browser with TanStack Query `useQuery` (not route loaders): every RPC takes the localStorage profile, which the server cannot read.
- Device state lives in the small localStorage stores of `src/lib/local.ts` (`useSyncExternalStore`, server snapshot = fallback); gate profile-dependent redirects on `useHydrated()` to avoid hydration mismatches.
- Reactions go through `useReact` in `src/lib/feedback.ts`: optimistic patch of every cached feed/reel query, then reconcile with the counts the RPC returns; never refetch the feed after "not my style", or Undo cannot restore the tile.
- Number/label formatting, breakout rules and plan-basics filtering are pure functions in `src/lib/format.ts` and `src/lib/checkin.ts`, covered by `src/test/live.test.ts` — screens never format numbers inline.
- Every number on screen comes from an RPC or the user; never hard-code counts or stats in copy.
- The app is a 430px phone column rendered in `__root.tsx` with a fixed bottom tab bar; page CTAs use `BottomDock` so they sit above it.
- Sticky page sub-bars go inside `AppHeader` children, never as a second sticky element with a hard-coded top offset.
- Full-screen Reels mode is a plain fixed overlay, not a Radix modal: a modal blocks taps on toasts, and the Undo toast must stay tappable.
- Small coloured text and white-on-colour pills use the `*-strong` tokens in `styles.css` (4.5:1 contrast); the plain brand tokens are for fills and large type.
