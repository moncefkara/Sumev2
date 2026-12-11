begin;

-- Keep staff assignments and privileged helpers outside the Data API schemas.
create schema sume_private;
revoke all on schema sume_private from public, anon, authenticated;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table sume_private.staff_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'owner')),
  granted_at timestamptz not null default now()
);

create table public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  respondent_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('student', 'worker', 'retired', 'freelancer', 'other')),
  age_range text not null check (age_range in ('18to24', '25to34', '35to49', '50plus')),
  bike_usage text not null check (bike_usage in ('daily', 'weekly', 'monthly', 'never')),
  ride_price text not null check (ride_price in ('100to200', '200to400', '400to700', '700plus')),
  bike_preference text not null check (bike_preference in ('electric', 'classic', 'both')),
  equipment text[] not null default '{}' check (
    cardinality(equipment) <= 3 and array_position(equipment, null) is null
    and equipment <@ array['babySeat', 'storageDeck', 'frontBasket']
  ),
  equipment_other text check (char_length(equipment_other) <= 160),
  purpose text not null check (purpose in ('work', 'school', 'fitness', 'other')),
  replace_transport text not null check (replace_transport in ('full', 'partial', 'depends', 'no')),
  suggestion text check (char_length(suggestion) <= 1000),
  created_at timestamptz not null default now()
);
create index survey_responses_respondent_idx on public.survey_responses (respondent_id);

create table public.survey_locations (
  response_id uuid not null references public.survey_responses(id) on delete cascade,
  position smallint not null check (position between 1 and 8),
  latitude numeric(5, 3) not null check (latitude between -90 and 90),
  longitude numeric(6, 3) not null check (longitude between -180 and 180),
  primary key (response_id, position),
  unique (response_id, latitude, longitude)
);

create table public.consent_records (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  response_id uuid references public.survey_responses(id) on delete set null,
  purpose text not null check (purpose in ('beta_testing', 'product_updates')),
  action text not null check (action in ('granted', 'withdrawn')),
  notice_version text not null check (char_length(notice_version) between 1 and 40),
  recorded_at timestamptz not null default clock_timestamp(),
  check (action = 'granted' or response_id is null)
);
create index consent_records_latest_idx on public.consent_records (user_id, purpose, id desc);
create unique index consent_records_response_purpose_idx
  on public.consent_records (response_id, purpose) where response_id is not null;

alter table public.profiles enable row level security;
alter table sume_private.staff_roles enable row level security;
alter table public.survey_responses enable row level security;
alter table public.survey_locations enable row level security;
alter table public.consent_records enable row level security;

revoke all on public.profiles, sume_private.staff_roles, public.survey_responses,
  public.survey_locations, public.consent_records from public, anon, authenticated, service_role;
revoke all on sequence public.consent_records_id_seq from public, anon, authenticated, service_role;

commit;
