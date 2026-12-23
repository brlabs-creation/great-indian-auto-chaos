# Analytics: measurement plan

**Main number: completed crew challenges for each weekly active crew.** A crew is one room, because the game has no accounts. A group that plays on two evenings counts as two crews.

`/admin` shows this number and the count of every step for 7 or 30 days. Definitions live in `packages/shared/src/analytics.ts`. The server refuses any event or property that is not on that list.

| Event | Sent by | Properties |
| --- | --- | --- |
| `landing_view` | Browser | none |
| `play_cta_clicked` | Browser | `entry_point` |
| `room_created` | Game server | `room_id_hash`, `challenge_id` if there is one |
| `room_joined` | Game server | `room_id_hash`, `crew_size` |
| `crew_ready` | Game server | `room_id_hash`, `lobby_seconds` |
| `match_started` | Game server | `room_id_hash`, `match_id`, `map_id`, `ruleset_version` |
| `match_completed` | Website, from the signed result | the same, plus `score`, `duration_ms`, `crash_count`, `exit_reason`, `validation` |
| `challenge_created` | Website | `challenge_id`, `source_match_id` |
| `challenge_opened` | Browser | `challenge_id` |
| `challenge_completed` | Website, after comparing | `challenge_id`, `outcome`, `score_delta` |
| `result_shared` | Browser | `challenge_id`, `share_method`, `result_type` |
| `campaign_qr_scanned` | Website | `campaign_event_id` |

Events may also carry `source` (the site someone came from), `campaign` (the event's address name) and `device` (phone, tablet or desktop).

## What is never stored

Nicknames, room codes, internet addresses, a visitor ID, or location. Room codes are hashed. Browser events are skipped when the browser sends Do Not Track or Global Privacy Control, so browser counts are lower than reality. Counts from the game server are complete.

Without a visitor ID, `landing_view` counts views and not people.

## Queries

```sql
-- Main number, by week
select date_trunc('week', created_at) as week,
       count(*) filter (where name = 'challenge_completed')::float
         / nullif(count(distinct props->>'room_id_hash') filter (where name = 'match_completed'), 0) as challenges_per_crew
from analytics_events group by 1 order by 1 desc;

-- How many rooms fill up, start and finish
select count(*) filter (where name = 'room_created') as made,
       count(*) filter (where name = 'crew_ready') as ready,
       count(*) filter (where name = 'match_started') as started,
       count(*) filter (where name = 'match_completed') as finished
from analytics_events where created_at > now() - interval '7 days';

-- How runs end
select props->>'exit_reason' as ending, count(*), round(avg((props->>'score')::int)) as average_score
from analytics_events where name = 'match_completed' group by 1;
```

Set `POSTHOG_KEY` to send a copy to PostHog. Rows are deleted after `ANALYTICS_DAYS` (90).
