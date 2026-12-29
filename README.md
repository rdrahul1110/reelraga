# Riyaz

Riyaz tells Instagram creators what to film next, based on what already works on their own page and in their niche. Then it helps them write the script, film it and check the result.

**Live app:** https://riyaz-ai.lovable.app
**Editor:** [Lovable project](https://lovable.dev/projects/30711df9-eb39-476a-b43a-e34370928fcf)

The repository is still called `reelraga`, the app's first name.

## Start here

| File | What it is for |
|---|---|
| [`docs/HANDOVER.md`](docs/HANDOVER.md) | **Read this first.** Where things stand, what is next, how to ship a change |
| [`AGENTS.md`](AGENTS.md) | Rules for anyone changing the code, people and AI agents |
| [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) | The full background: product, features, architecture, database, design, decisions, bugs, roadmap |
| [`docs/COMPETITOR_FINDER.md`](docs/COMPETITOR_FINDER.md) | How Riyaz finds creators like you (private test) |
| [`docs/niche-finder-playbook.md`](docs/niche-finder-playbook.md) | Lessons from the older niche finder tests |

## Run it

```sh
bun install
bun run dev      # local app
bun run test     # unit tests
bun run build
```

This repository holds the website only. The database and the server functions live in Supabase and have no copy here.
