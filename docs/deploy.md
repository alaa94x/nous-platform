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

**Filter names must be the package names, not the folder names**: `@nous/web`
and `@nous/admin`, not `web` and `admin`. With the wrong name `pnpm --filter`
can match nothing and skip the build silently while the command still exits
0, so the old build keeps running under `pm2` after "deploy".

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
behind an admin-controlled setting that starts off. A deploy that includes
such work is safe to run even before the feature is reviewed: visitors keep
seeing the current behavior until the setting is switched on in the admin
dashboard (Content settings).

## Rollback

A dedicated `docs/rollback-home-world.md`, with the exact commands for
backing out of the home-page redesign on this server, is still to be written
as part of that work.
