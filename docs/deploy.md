# Deploying to production (Contabo)

The site is self-hosted on the user's own Contabo server. Pushing to GitHub
does **not** deploy anything by itself; these steps must be run on the server.

## Standard deploy

```bash
cd /var/www/nous-platform
git pull --ff-only origin main
pnpm install --frozen-lockfile
pnpm --filter @nous/web build
pnpm --filter @nous/admin build
pm2 restart all --update-env
```

Run this after merging a branch into `main` on GitHub. `git pull --ff-only`
refuses to run if the server's checkout has diverged from `origin/main` (local
changes, a different commit) instead of silently merging; if it refuses, stop
and look at why before forcing anything.

`pnpm --filter web` and `pnpm --filter admin` work as well: pnpm finds
`@nous/web` and `@nous/admin` from the short name when nothing else is called
that.

## Before relying on `pm2 restart all`

`pm2 restart all` restarts every process `pm2` manages on the box, not only
this project's. Run `pm2 list` once to see what is actually running there. If
anything other than this project's web/admin processes shows up, restart them
by name instead, e.g.:

```bash
pm2 restart nous-web nous-admin --update-env
```

(Swap in the real process names from `pm2 list`.)

## Database migrations

This deploy command does **not** run any SQL. New files in
`packages/db/migrations/` are not applied automatically; each one needs to be
run against the production database by hand (Supabase). Check, for every
merge, whether it adds a new migration file, and if so, whether it has
already been run on production before you assume it has.

## Feature flags

New, unfinished work (like the home page redesign behind `home_world`) ships
behind an admin-controlled setting that starts off: visitors keep the current
home page until it is switched on in the admin dashboard (Content settings).

That covers only what is behind the setting. Anything changed in a shared part
(the command bar, the hero, the current sections) is live for every visitor as
soon as it is deployed, and a broken build or restart affects the whole site.
Check `/` and `/ar` after each deploy, not only the preview pages.

## Rollback

A dedicated `docs/rollback-home-world.md`, with the exact commands for
backing out of the home-page redesign on this server, is still to be written
as part of that work.
