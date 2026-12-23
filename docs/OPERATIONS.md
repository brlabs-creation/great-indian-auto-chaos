# Running it online

Three parts: the **website** (Next.js, for example on Vercel), the **game server** (one machine that stays on), and a **Postgres database** (for example Supabase). Settings are explained in [`apps/web/.env.example`](../apps/web/.env.example) and [`apps/game-server/.env.example`](../apps/game-server/.env.example).

## First deployment

1. Make the database. Run the migration with its direct address:
   `DATABASE_URL=... npm run db:migrate`
2. Make three different random secrets, for example with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. Put the game server online with HTTPS and WebSockets. Set `NODE_ENV=production`, `ALLOWED_ORIGINS`, `TRUSTED_PROXIES`, `METRICS_TOKEN`, `WEB_URL`, `INTERNAL_SECRET`, and `DATA_DIR` on a disk that survives restarts.
4. Set the website's `NEXT_PUBLIC_GAME_SERVER_URL`, `SITE_URL`, `DATABASE_URL`, `INTERNAL_SECRET` (the same one), `SESSION_SECRET`, `QR_SECRET` and `ADMIN_KEYS`. Then build it. `NEXT_PUBLIC_GAME_SERVER_URL` is fixed at build time.
5. Make your admin key yourself with `npm run admin:key -- <name> publisher`. The key is shown once. Only its hash goes into `ADMIN_KEYS`.
6. Check `/healthz` on the game server and `/api/health` on the website. Then play one run with four devices and make a challenge.

## Admin roles

| Role | Can |
| --- | --- |
| viewer | See everything in `/admin` |
| editor | Also write drafts, and take down or review challenges |
| publisher | Also publish, unpublish, use the switches, replace QR codes and confirm client approval |

Every change is written to a log that the database refuses to edit or delete. To remove someone, take their line out of `ADMIN_KEYS` and restart. Their session stops at once.

## Something is wrong

| Problem | Do this |
| --- | --- |
| Campaign must stop now | `/admin`, turn **Campaign pages** off. Pages and QR codes stop at once |
| A challenge has a bad crew name | `/admin`, **Take down**. The link then says there is no challenge |
| A score looks wrong | `/admin`, **Review**. It leaves the leaderboard while you look |
| A QR code leaked | Open the event, **Replace code**. Old prints stop working |
| The database is down | Playing still works. Results wait on the game server's disk and are sent when it is back. Challenges and campaign pages say they are not available |
| The website is down | Rooms that are open keep playing. Nobody new can come in |
| The game server restarted | Open rooms end and players are told. Finished results are safe on disk |

## Going back a version

- **Website:** promote the previous deployment (on Vercel: Deployments, Promote).
- **Game server:** deploy the previous commit. Wait for a quiet moment, because a restart ends open rooms.
- **Database:** migrations only add things, so older code keeps working. Take a backup before a new migration. There is no automatic way back.
- If the rules changed, raise `RULES.version`. Older challenges then say the game was updated, instead of comparing unfairly.

## What to watch

- `/healthz` on the game server and `/api/health` on the website, every minute. Alert after two failures. `/api/health` answers 503 when the database is away.
- `/metrics` (needs `METRICS_TOKEN`): step time, rooms, disconnects, errors, and `results_retried`, which climbs while the website cannot be reached.
- Log lines with `"level":"error"`. Logs are JSON and contain no names or room codes.

## Before a public launch

- Written client approval for each event, the route (`apps/web/src/config/route.ts`) and any brand material.
- A legal check of the privacy page, and a contact address in `PRIVACY_CONTACT`.
- `npm run measure:load` on the real server. Only a laptop has been measured.
- A round on real Android phones and iPhones over mobile data.
