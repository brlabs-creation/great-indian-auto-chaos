# Audit 3: performance, security, rights and readiness

24 December 2026. Production build of `0a8ef36` plus the fixes below, on the development laptop: i7-9750H, Intel UHD 630, Windows 11, installed Chrome, Node 24, Postgres 19 beta. Only local test copies with made-up data were attacked. The public website was not touched.

## A. Verdict: CONDITIONAL

The software passed everything that could be tested on one computer. It is **not ready for a public launch** until these are done. None of them is a code problem.

1. The game server and a database are hosted. Without them, online rooms cannot work on the public website.
2. `npm run measure:load` and four real phones have been run against that hosted server, over mobile data.
3. The privacy page has a contact address and a legal check.
4. The client has approved in writing any NoKlu name, picture, route or event that is shown.

## B and C. Findings

| | Area | Finding and evidence | Effect | State |
| --- | --- | --- | --- | --- |
| P1 | Security | The public analytics address read a whole request before checking its size. It took all 60 MB of a test request, then said no | A few such requests at once could use up the server's memory | **Fixed.** It stops at 2 KB, the server-to-server addresses at 64 KB |
| P1 | Reliability | When the game server died, "Reconnecting" went on for more than 40 s and the countdown restarted with every failed try | Players wait for a seat that is gone | **Fixed.** They are told at once, and after 19 s the run is given up |
| P1 | Capacity | The default limit of 200 rooms used 104% of one CPU core | Everyone would lag | **Fixed.** The default is 100, measured at 48% |
| P2 | UX | Missing 3D files led to "The graphics stopped" instead of "Check your connection" | Wrong advice | **Fixed** |
| P2 | Operations | The website had no health check | A broken database goes unnoticed | **Fixed.** `/api/health` answers 503 then |
| P2 | Security | No instruction to browsers to stay on HTTPS | The first visit could be read on open Wi-Fi | **Fixed** |
| P3 | Operations | A connection that broke while joining wrote an error to the log | Noise. The seat was freed | **Fixed** |
| P3 | Performance | Each new visit to the game page keeps about 0.2 MB. 20 visits: 11 to 14.4 MB. All 40 graphics contexts were closed | None in normal use | Accepted |
| P3 | Security | The page policy allows inline scripts, because Next.js writes them into static pages | Weaker second line of defence. No way to insert a script was found | Accepted |
| P3 | Security | Request limits are counted in each process, and trust the last forwarded address | On several website instances the limits add up. Without a proxy in front, a visitor can fake the address | Accepted. Run the site on Vercel or behind a proxy |
| P3 | Operations | One game server process. A restart ends open runs | Restart in quiet hours | Accepted, documented |
| P3 | UX | Unknown challenge links show "No challenge here" with status 200 instead of 404 | None for people. The page asks search engines to stay away | Accepted |

Owner of all fixes: BR Labs. No P0 was found.

## Attacks tried

`npm run test:attack`, 13 of 13 stopped after the fixes (11 of 13 before, not counting one check that was too strict).

| Try | Result |
| --- | --- |
| Send a score: unsigned, wrong secret, old, changed, or signed for another address | 401 each time |
| Deliver a finished match again with a higher score | The first score stays |
| Script as a crew name | Shown as text |
| Guess challenge links, 44 tries | Nothing. 128 random bits |
| Invented or server-only analytics events | 400 |
| Huge request | Cut off |
| Admin pages without a key, with a forged or an expired session | Sent to the login |
| Publisher's button as a visitor, as a viewer, or from another website | Refused, nothing changed |
| Secrets or source maps in the browser files | None in 26 files |
| Missing browser protections | Present |
| Junk and oversized messages to the game server | Connection closed, server healthy |
| List or guess rooms | No list. 30 guesses a minute, 1 billion codes |
| Read the 8 tables as Supabase's public role, with full grants | Nothing to read, add or change |

Covered by the room tests and `test:challenge`: another role's controls, taking a held seat, old and repeated messages, floods, expired challenges, comparing runs with different rules, and a run the crew walked out of. Also checked: no secrets in the Git history, no names in 264 log lines, and the admin cookie is `HttpOnly` and `SameSite=Strict`.

**Not tested:** Supabase itself, the host's TLS, a large attack from many addresses, and a review by an outside security tester.

## When things break

`npm run test:failures`, 5 of 5.

| What breaks | What people see |
| --- | --- |
| Database away | All 7 pages open in under 0.2 s and say what is not available |
| 3D files missing | A message and a Reload button that works |
| 90 KB/s line | First words after 0.4 s, ready after 14 s |
| Hidden tab | Practice pauses by itself |
| Game server dies in a run | Told at once, given up after 19 s, a new room works. The run is lost |

Lost graphics, a lost player, a leaving host, an idle room and unsent results are covered by the other suites.

## D. Measurements

| Landing page | Download | Main picture | Layout shift |
| --- | --- | --- | --- |
| Laptop | 362 KB | 0.5 s | 0 |
| Phone size, fast 4G, CPU 4 times slower | 365 KB | 0.7 s | 0 |
| Phone size, slow 4G, CPU 4 times slower | 363 KB | 1.0 s | 0.001 |

| Game page | Until you can pick a seat | Download | Models | Frames a second | Frame time p95 | Draw calls | Triangles | Memory |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Laptop, high quality | 2.9 s | 1,062 KB | 274 KB | 60 | 16.8 ms | 187 | 411,000 | 12.8 MB |
| Phone size, fast 4G, CPU 4 times slower, low quality | 5.7 s | 1,021 KB | 274 KB | 58 | 16.8 ms | 111 | 246,000 | 11.9 MB |
| Phone size, slow 4G, CPU 4 times slower | 9.0 s | 1,000 KB | 274 KB | not measured | | | | |

`node tools/perf.mjs`. A slowed-down laptop is **not a phone**: its graphics chip was not slowed. Texture memory was not measured. Game server numbers are in [audit 2](2-gameplay.md#5-netcode).

## E. Dependencies

`npm audit`: 0 known problems. `npm run audit:assets`: 233 production packages, all with a known licence that allows commercial use. Main ones: Next.js 16.5.3, React 19.3.1, three 0.187.0, React Three Fiber 9.8.2, Colyseus 0.18.30, postgres 4.3.0, sharp 0.35.6, zod 4.6.7, ws 8.23.4. The full list is in `licenses/THIRD_PARTY_NOTICES.md`.

## F. Assets

No exceptions. Models, sounds, signs and pictures were made for this project. Fonts are SIL OFL 1.1, icons ISC. No NoKlu material, no non-commercial, editorial or unknown licences. `licenses/ASSET_CREDITS.csv` still says "pending human review" for every line: a person at BR Labs should sign it off.

## H. Final run

| Check | Result |
| --- | --- |
| Lint, types, production build | Pass |
| Unit and room tests | 130 of 130 |
| Practice in the browser | 8 of 8. Run alone: once, with three other suites at the same time, a page took more than 40 s to load |
| Four browsers, network trouble, challenges | Pass, 4 of 4, pass |
| Attacks, failures | 13 of 13, 5 of 5 |
| Assets and known vulnerabilities | Clean |

## I. Before you press publish

- [ ] Host the game server and database, then follow [OPERATIONS.md](../OPERATIONS.md)
- [ ] `npm run measure:load` on that server, then set `MAX_ROOMS`
- [ ] One run with four real phones, at least one iPhone, over mobile data
- [ ] Alerts on `/healthz` and `/api/health`
- [ ] Try the campaign switch and going back a version once
- [ ] Privacy contact, legal check, client approvals, asset sign-off
- [ ] Five to eight people who have never seen the game

**Going back:** promote the previous website deployment and redeploy the previous game server. Both must have the same rules version. The database needs no change.
