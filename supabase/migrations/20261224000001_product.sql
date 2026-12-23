-- The Great Indian Auto Chaos: results, challenges, campaign and analytics.
-- Only the website's server reads and writes these tables. Row level security is on with no policies,
-- so Supabase's public API (roles anon and authenticated) can neither read nor write anything here.

create table game_matches (
  id uuid primary key,
  room_id_hash text not null check (room_id_hash ~ '^[0-9a-f]{12}$'),
  map_id text not null,
  ruleset_version text not null,
  seed text not null,
  started_at timestamptz not null,
  ended_at timestamptz not null check (ended_at >= started_at),
  score integer not null check (score >= 0),
  duration_ms integer not null check (duration_ms >= 0),
  end_reason text not null check (end_reason in ('destination', 'jelly_ejected', 'time_up')),
  validation_status text not null check (validation_status in ('valid', 'assisted')),
  -- Taken off the leaderboard by an admin. The only column that may change.
  flagged boolean not null default false,
  -- The server's full record without player names.
  record jsonb not null,
  created_at timestamptz not null default now()
);

create function keep_match_unchanged() returns trigger language plpgsql set search_path = '' as $$
begin
  if (to_jsonb(new) - 'flagged') is distinct from (to_jsonb(old) - 'flagged') then
    raise exception 'a finished match cannot be changed';
  end if;
  return new;
end $$;
create trigger game_matches_unchanged before update on game_matches for each row execute function keep_match_unchanged();

create table challenges (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{22}$'),
  -- One challenge per match, so pressing the button twice returns the same link.
  source_match_id uuid not null unique references game_matches (id) on delete cascade,
  crew_name text not null check (char_length(crew_name) between 1 and 24),
  score integer not null,
  duration_ms integer not null,
  end_reason text not null,
  map_id text not null,
  ruleset_version text not null,
  seed text not null,
  max_autopilot_seconds integer not null,
  status text not null default 'open' check (status in ('open', 'claimed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at > created_at)
);

create table challenge_attempts (
  -- One comparison per rival match, however often its result is delivered.
  rival_match_id uuid primary key references game_matches (id) on delete cascade,
  challenge_id text not null references challenges (id) on delete cascade,
  crew_name text not null check (char_length(crew_name) between 1 and 24),
  outcome text not null check (outcome in ('won', 'lost', 'tied', 'void')),
  void_reason text,
  score_delta integer not null,
  created_at timestamptz not null default now(),
  check ((outcome = 'void') = (void_reason is not null))
);
create index challenge_attempts_challenge on challenge_attempts (challenge_id);

create table campaign_images (
  id uuid primary key,
  webp bytea not null check (octet_length(webp) <= 600000),
  created_at timestamptz not null default now()
);

create table campaign_events (
  id uuid primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,48}$'),
  title text not null check (char_length(title) between 3 and 80),
  body text not null check (char_length(body) <= 600),
  -- Shown only once `client_approved` is true.
  place text not null default '' check (char_length(place) <= 60),
  map_id text not null,
  environment text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  image_id uuid references campaign_images (id) on delete set null,
  -- Part of every QR code. A new value makes the old codes stop working.
  qr_key text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'unpublished')),
  client_approved boolean not null default false,
  version integer not null default 1,
  updated_by text not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table admin_audit_log (
  id bigint generated always as identity primary key,
  admin_name text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create function refuse_change() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'the audit log can only be added to';
end $$;
create trigger admin_audit_log_append_only before update or delete or truncate on admin_audit_log for each statement execute function refuse_change();

create table analytics_events (
  id bigint generated always as identity primary key,
  name text not null,
  props jsonb not null,
  source text,
  campaign text,
  device text,
  created_at timestamptz not null default now()
);
create index analytics_events_name_time on analytics_events (name, created_at);
create index game_matches_board on game_matches (score desc) where validation_status = 'valid' and not flagged;

alter table game_matches enable row level security;
alter table challenges enable row level security;
alter table challenge_attempts enable row level security;
alter table campaign_images enable row level security;
alter table campaign_events enable row level security;
alter table settings enable row level security;
alter table admin_audit_log enable row level security;
alter table analytics_events enable row level security;
