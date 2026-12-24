# Audit 2: gameplay, balance and netcode

24 December 2026. Rules `slice-1` (before) and `slice-2` (after), development laptop (i7-9750H).

**Every player in this audit is synthetic.** No real person played. These numbers show what the rules do to a crew that reacts late or overlooks things. They do not show that the game is fun, that people come back, or that they would rematch. Five to eight real people should play before launch.

How it was measured:

| Tool | What it does | Sample |
| --- | --- | --- |
| `tools/balance.mts` | Whole runs with made-up crews: first-timers react after 0.47 s and overlook 28% of hazards, regulars 0.3 s and 10%, experts 0.2 s and 2% | 240 roads for each of 20 crews, the same roads before and after |
| `tools/load.mts` | Real server, real sockets, the browser's own prediction code, slowed lines | 12 runs for the netcode, 325 runs for capacity |
| `tools/crew.mjs`, `tools/network.mjs`, `tools/e2e.mjs` | Four real browser windows, reconnecting, touch, keyboard | Pass or fail |

## 1. Problems, worst first

| | Problem | How to see it | Now |
| --- | --- | --- | --- |
| P1 | New crews nearly always lose. 78% of first-timer runs ended with the jelly gone | `balance.mts`, first-timers | 52% |
| P1 | The Navigator barely mattered to safety. A crew with nobody in that seat arrived *more* often (99%) than one with a regular in it (80%), because only the Navigator can pick the risky road | Navigator idle against regulars | Calling a hazard out now softens the hit. 99% against 96% |
| P1 | The how-to card promised extra points for a perfect bounce. It paid nothing | Bounce over a breaker | Pays 50 |
| P2 | One lost seat ends the run fast: without a Jelly Master the jelly was gone after 25 s | Jelly Master idle | 34 s, so friends have time to notice |
| P2 | The Navigator's road buttons are dark between splits, without a reason | Play Navigator | A sign counts down to the next split |
| P2 | The server allowed 200 rooms, which fills a whole CPU core | `load.mts` | Limit is 100 |
| P3 | A socket that broke half-way through joining wrote an error to the log. The seat was freed correctly | Cut the line during the join | Fixed |
| P3 | Drops give more than half of all points | Points by source, below | Kept. It is the simplest thing to understand |

There were no P0 problems. Checked and fine: one crash is counted once, however long the contact lasts. The road always has a way through. Rivals get the same road, map and rules.

## 2. The four roles

How much a seat matters: what the same crew scores when nobody sits there (regulars, `slice-2`, full crew 4,429).

| Role | Score without it | Arrives without it | Key presses a minute | Agency (my view) |
| --- | --- | --- | --- | --- |
| Driver | 3,020 | 80% | 256 | 5 of 5. Skill here decides most: an expert Driver adds about 770 |
| Navigator | 3,241 | 99% | 18 | 3 of 5. Decides reward, now also damage |
| Jelly Master | 1,326 | 0% | 184 | 5 of 5. The run cannot be finished without them |
| Chaos Manager | 3,927 | 94% | 7 | 3 of 5. Seven big moments a minute, and long waits between them |

No role is powerless. The Driver and the Jelly Master carry more than the other two. Chaos Manager is the seat to watch with real players.

Power-ups alone, `slice-2`: shield 4,209, magnet 4,187, turbo 3,913, all three 4,429. None makes the others pointless.

## 3. Changes to the rules

Each was measured alone first, then together.

| Setting | Before | After | Why |
| --- | --- | --- | --- |
| `hits.majorStability` | 27 | 24 | Four crashes in a row ended a run. Now it takes five |
| `hits.bracedFactor` | none | 0.6 | A hit the Navigator called out does 40% less damage |
| `jelly.drainPerS` | 14 | 8 | Tilting is still fatal, but a crew can react |
| `score.perfectBounce` | 0 | 50 | Keeps the promise on the card and pays for timing |

Not changed: steering, speed, warning distances, cooldowns, run length. Nothing measured spoke against them.

A stronger version (crash 22 or 20) was tried and dropped. Regulars then lost only 2% of runs, which leaves no tension.

The rules are now called `slice-2`. Open challenges made under `slice-1` can no longer be won, because the numbers would not be comparable.

## 4. Before and after

| Synthetic crew, 240 roads each | Arrives | Score | Middle 80% of scores | Jelly left |
| --- | --- | --- | --- | --- |
| First-timers | 22% → **48%** | 2,334 → 3,122 | 2,035 to 4,250 | 5 → 15 |
| Regulars | 80% → **96%** | 3,850 → 4,429 | 3,615 to 5,050 | 48 → 68 |
| Experts | 100% → 100% | 4,936 → 5,300 | 4,845 to 5,750 | 87 → 92 |
| Mixed, first-time Driver | 59% → **93%** | 2,962 → 3,780 | 2,705 to 4,595 | 26 → 49 |
| Nobody plays | 0% → 0% | 122 → 181 | 0 to 475 | 0 → 0 |
| First-timers, always safe road | 60% → 90% | 2,310 → 2,937 | 2,070 to 3,645 | 25 → 47 |
| First-timers, always risky road | 13% → 44% | 2,328 → 3,189 | 2,035 to 4,280 | 3 → 13 |

The risky road is now a real choice for new crews: more points, half the chance to arrive. Before, it paid them nothing extra. Runs that arrive take about 77 s, inside the 60 to 90 s target.

**Risk:** regulars at 96% may be too comfortable for people who play often. If real crews say so, raise `hits.majorStability` first.

Where a regular crew's points come from, `slice-2`: drops 2,643, surviving 763, dodging 453, arriving 416, bounces 311, risky roads 297, crew goal 181, crashes −605.

## 5. Netcode

| Line | Runs finished | Key press to server answer | Update gap, p95 | Steering guess wrong by, p95 |
| --- | --- | --- | --- | --- |
| Same machine | 3 of 3 | 51 ms, p95 84 | 71 ms | 0.08 m |
| 50 ms round trip | 3 of 3 | 100 ms, p95 133 | 68 ms | 0.13 m |
| 150 ms, jumpy | 3 of 3 | 199 ms, p95 234 | 84 ms | 0.52 m |
| 300 ms, very jumpy | 3 of 3 | 349 ms, p95 414 | 115 ms | 0.47 m |

- The player's own steering shows at once, because the browser runs the same rules ahead. The last column is how far that guess was off when the server answered. Lanes are 2.9 m apart. The picture glides to the right place.
- Leaning and bouncing are guessed ahead the same way. Power-ups, pings and road choices wait for the server's answer.
- Each player uses 1.7 KB/s down and 0.6 KB/s up, about 200 KB for a run.
- Coming back after a lost connection is tested in `crew.mjs`: about one second to the same seat.
- The lines are simulated on one computer. A real mobile network also loses packets.

| Rooms at once | Runs finished | CPU, one core | Rules step, p50 / p99 | Update gap, p95 |
| --- | --- | --- | --- | --- |
| 25 | 25 of 25 | 15% | 0.08 / 0.25 ms | 67 ms |
| 100 | 100 of 100 | 48% | 0.07 / 0.19 ms | 69 ms |
| 200 | 200 of 200 | **104%** | 0.07 / 0.20 ms | 96 ms |

The rules cost almost nothing. Sending updates is the expensive part. The players ran on the same laptop as the server, so these numbers are only valid for this machine.

## 6. What only real players can answer

Is it funny? Do four friends talk to each other? Is Chaos Manager bored? Do they press "Go again"? Do they send the challenge? The analytics events for the last two exist (see [ANALYTICS.md](../ANALYTICS.md)) but hold no real data yet.

## 7. Rules slice-3 (fix prompt 1, 24 December 2026)

Still **simulated players**, not people. The made-up crews changed too, so read the new table by itself: the Navigator now also uses the lane map (misreading a row half as often as they would overlook something on the road), and the Driver follows a mark unless something closer is in the way.

| Rule | slice-2 | slice-3 | Why |
| --- | --- | --- | --- |
| Perfect bounce | 50 | 25, 50, then 75 in a row | Timing should beat luck |
| Bounce pressed while recharging | free | costs 0.35 jelly and ends the row. The first 0.35 s after a bounce are free | Hammering the button was the best strategy in an outside audit |
| Lane map and marks | none | Navigator only, 170 m ahead. A mark holds until the next obstacle | Something only the Navigator can do |
| Safe road, chosen | 0 | 75. Nothing when nobody decides | Both roads are a real choice |
| Every 25 jelly drops | nothing | one charge back for the power used longest ago, up to three | Links the Chaos Manager to the Driver |
| First quarter of the road | same as the rest | gaps 45% wider, few barriers, no traffic | Kinder first minute, equal for rivals |
| Jelly healing | 1.8 a second | 0.2 | Regular crews won 99% of runs otherwise |
| Tilting | 8 a second | 4 | New crews lost most of their jelly here |
| Bump | 11 | 3 (the 50 points stay) | Same |
| Crash | 24 | 21.5 | Crashes now decide a run |
| Crash after a ping | 60% | 80% | Regular crews became too safe |

| Simulated crew | slice-2 arrives | slice-3 arrives | slice-2 mean score | slice-3 mean | slice-3 median |
| --- | --- | --- | --- | --- | --- |
| First-timers | 48% | 60% | 3,122 | 3,277 | 3,320 |
| Regulars | 96% | 91% | 4,429 | 4,336 | 4,445 |
| Experts | 100% | 100% | 5,300 | 5,308 | 5,345 |
| Mixed (first-time driver) | 93% | 73% | 3,780 | 3,644 | 3,735 |

slice-2 numbers: 240 roads for each crew. slice-3: 960.

| Target | Result | Met |
| --- | --- | --- |
| First-timers arrive 60 to 75% | 60% | yes, at the lower edge |
| Regulars arrive 80 to 92% | 91% | yes, at the upper edge |
| Hammering bounce scores less than playing properly | median 2,725 against 4,445, 14% arrive | yes |
| Any idle seat lowers the median by 10% or more | Driver −33%, Navigator −29%, Jelly Master −54%, Chaos Manager −25% | yes |

**The trade-off.** New and regular crews are close together: whatever helps one helps the other. Both targets fit only when crashes matter a lot and healing hardly at all. If real first-timers struggle, widen `gentleStart.spacing` first, because it helps them most.

**What the marks are worth.** Little, for made-up players: first-timers who ignore them arrive 57% instead of 60%, regulars 90% instead of 91%. The arrival rate without a Navigator is still high (98%), because that crew never takes a risky road. The seat pays in points, not in safety. Whether friends enjoy calling lanes is a question for real people.

**The map is a hint, not a secret.** Every browser receives the whole road, so that steering can react at once. Someone who changes their own browser could show the map in another seat. It wins nothing the Navigator would not have told them.
