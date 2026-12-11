begin;

alter table sume_private.staff_roles add column totp_factor_id uuid
  references auth.mfa_factors(id) on delete set null;

create table sume_private.web_sessions (
  id_hash text primary key check (id_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- GoTrue can replace its session during MFA. Check the provider row on use.
  auth_session_id uuid not null unique,
  role text not null check (role in ('rider', 'admin', 'owner')),
  staff_factor_id uuid,
  mode text not null check (mode in ('active', 'mfa', 'recovery')),
  sealed text not null check (octet_length(sealed) between 20 and 65536),
  expires_at timestamptz not null,
  last_activity timestamptz not null default clock_timestamp(),
  lease uuid,
  lease_until timestamptz,
  check (mode <> 'mfa' or role <> 'rider')
);
create index web_sessions_user_idx on sume_private.web_sessions(user_id);
create index web_sessions_expiration_idx on sume_private.web_sessions(expires_at);

create table sume_private.auth_rate_windows (
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  bucket bigint not null,
  attempts int not null check (attempts between 1 and 100),
  primary key (key_hash, bucket)
);
alter table sume_private.web_sessions enable row level security;
alter table sume_private.auth_rate_windows enable row level security;
revoke all on sume_private.web_sessions, sume_private.auth_rate_windows from public, anon, authenticated, service_role;

create function public.sume_auth_rate(p_key text, p_limit int)
returns boolean language sql security definer set search_path = ''
as $$
  with hit as (
    insert into sume_private.auth_rate_windows(key_hash, bucket, attempts)
      values (p_key, floor(extract(epoch from statement_timestamp()) / 600)::bigint, 1)
      on conflict (key_hash, bucket) do update
      set attempts = least(sume_private.auth_rate_windows.attempts + 1, 100)
      returning attempts
  ) select attempts <= p_limit and p_limit between 1 and 99 from hit
$$;
revoke all on function public.sume_auth_rate(text, int) from public, anon, authenticated, service_role;
grant execute on function public.sume_auth_rate(text, int) to service_role;

create function public.sume_auth_state(p_action text, p jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  row_session sume_private.web_sessions;
  actor uuid;
  provider_session uuid;
  assigned text;
  current_timepoint timestamptz := clock_timestamp();
  key_hash text := p ->> 'id';
begin
  if p_action = 'identity' then
    actor := (p ->> 'user')::uuid;
    select role into assigned from sume_private.staff_roles where user_id = actor;
    return jsonb_build_object('role', coalesce(assigned, 'rider'), 'factor',
      (select totp_factor_id from sume_private.staff_roles where user_id = actor));
  elsif p_action = 'create' then
    actor := (p ->> 'user')::uuid;
    provider_session := (p ->> 'sid')::uuid;
    select role into assigned from sume_private.staff_roles where user_id = actor;
    assigned := coalesce(assigned, 'rider');
    if not exists (select 1 from auth.sessions where id = provider_session and user_id = actor)
       or not exists (select 1 from auth.users where id = actor and email_confirmed_at is not null)
       or assigned <> (p ->> 'role')
       or (p ->> 'mode' = 'active' and assigned <> 'rider') then
      return null;
    end if;
    insert into sume_private.web_sessions (id_hash, user_id, auth_session_id, role, mode, sealed, expires_at)
    values (key_hash, actor, provider_session, assigned, p ->> 'mode', p ->> 'sealed',
      current_timepoint + case
        when p ->> 'mode' = 'recovery' then interval '10 minutes'
        when assigned = 'rider' then interval '720 hours'
        else interval '8 hours' end)
    returning * into row_session;
    return to_jsonb(row_session);
  elsif p_action = 'revoke_provider' then
    delete from sume_private.web_sessions where auth_session_id = (p ->> 'sid')::uuid and user_id = (p ->> 'user')::uuid;
    delete from auth.sessions where id = (p ->> 'sid')::uuid and user_id = (p ->> 'user')::uuid;
    return 'true'::jsonb;
  end if;

  select * into row_session from sume_private.web_sessions where id_hash = key_hash for update;
  if not found then return null; end if;
  select role into assigned from sume_private.staff_roles where user_id = row_session.user_id;
  if p_action = 'revoke'
      or row_session.expires_at <= current_timepoint
      or (row_session.role <> 'rider' and row_session.last_activity <= current_timepoint - interval '30 minutes')
      or row_session.role <> coalesce(assigned, 'rider')
      or (row_session.role <> 'rider' and row_session.mode = 'active' and not exists (
        select 1 from sume_private.staff_roles sr join auth.mfa_factors f on f.id = sr.totp_factor_id
        where sr.user_id = row_session.user_id and f.user_id = sr.user_id
          and f.id = row_session.staff_factor_id and f.status = 'verified' and f.factor_type = 'totp'
      )) then
    delete from sume_private.web_sessions where id_hash = key_hash;
    delete from auth.sessions where id = row_session.auth_session_id;
    return null;
  end if;

  if p_action not in ('mfa_complete', 'release') and not exists (
    select 1 from auth.sessions
    where id = row_session.auth_session_id and user_id = row_session.user_id
      and (row_session.role = 'rider' or row_session.mode <> 'active'
        or (aal = 'aal2' and factor_id = row_session.staff_factor_id))
  ) then
    if row_session.mode = 'mfa' and row_session.lease_until > current_timepoint then
      return 'false'::jsonb;
    end if;
    delete from sume_private.web_sessions where id_hash = key_hash;
    return null;
  end if;

  if p_action = 'revoke_other' and row_session.mode = 'recovery'
      and row_session.lease = (p ->> 'lease')::uuid and row_session.lease_until > current_timepoint then
    delete from sume_private.web_sessions where user_id = row_session.user_id and id_hash <> key_hash;
    delete from auth.sessions where user_id = row_session.user_id and id <> row_session.auth_session_id;
    return 'true'::jsonb;
  elsif p_action = 'revoke_all' and row_session.mode = 'recovery'
      and row_session.lease = (p ->> 'lease')::uuid and row_session.lease_until > current_timepoint then
    delete from sume_private.web_sessions where user_id = row_session.user_id;
    delete from auth.sessions where user_id = row_session.user_id;
    return 'true'::jsonb;
  elsif p_action = 'delete_account' and row_session.mode = 'active' then
    if row_session.role = 'owner' then
      perform pg_advisory_xact_lock(78135621);
      if (select count(*) from sume_private.staff_roles where role = 'owner') <= 1 then
        return 'false'::jsonb;
      end if;
    end if;
    delete from public.survey_responses where respondent_id = row_session.user_id;
    delete from auth.users where id = row_session.user_id;
    return 'true'::jsonb;
  elsif p_action = 'inspect' then
    return to_jsonb(row_session);
  elsif p_action = 'touch' and row_session.mode = 'active' then
    update sume_private.web_sessions set last_activity = current_timepoint
      where id_hash = key_hash returning * into row_session;
    return to_jsonb(row_session);
  elsif p_action = 'lease' then
    if row_session.lease_until > current_timepoint then return 'false'::jsonb; end if;
    update sume_private.web_sessions
      set lease = gen_random_uuid(), lease_until = current_timepoint + interval '20 seconds'
      where id_hash = key_hash returning * into row_session;
    return to_jsonb(row_session);
  elsif p_action in ('save', 'mfa_complete', 'release')
      and row_session.lease = (p ->> 'lease')::uuid and row_session.lease_until > current_timepoint then
    if p_action = 'mfa_complete' and (row_session.mode <> 'mfa' or not exists (
      select 1 from sume_private.staff_roles sr join auth.mfa_factors f on f.id = sr.totp_factor_id
      join auth.sessions a on a.user_id = f.user_id and a.factor_id = f.id
      where sr.user_id = row_session.user_id and f.user_id = sr.user_id
        and f.id = (p ->> 'factor')::uuid and f.status = 'verified' and f.factor_type = 'totp'
        and a.id = (p ->> 'sid')::uuid and a.aal = 'aal2'
    )) then return null; end if;
    if p_action = 'save' and ((p ->> 'sid')::uuid is distinct from row_session.auth_session_id
      or not exists (select 1 from auth.sessions where id = row_session.auth_session_id and user_id = row_session.user_id))
      then return null; end if;
    if p_action = 'mfa_complete' and (p ->> 'sid')::uuid <> row_session.auth_session_id then
      delete from auth.sessions where id = row_session.auth_session_id;
    end if;
    update sume_private.web_sessions
      set sealed = case when p_action = 'release' then sealed else p ->> 'sealed' end,
          id_hash = case when p_action = 'mfa_complete' then p ->> 'new_id' else id_hash end,
          auth_session_id = case when p_action = 'mfa_complete' then (p ->> 'sid')::uuid else auth_session_id end,
          mode = case when p_action = 'mfa_complete' then 'active' else mode end,
          staff_factor_id = case when p_action = 'mfa_complete' then (p ->> 'factor')::uuid else staff_factor_id end,
          last_activity = case when p_action = 'mfa_complete' then current_timepoint else last_activity end,
          lease = null, lease_until = null
      where id_hash = key_hash returning * into row_session;
    return to_jsonb(row_session);
  end if;
  return null;
end;
$$;
revoke all on function public.sume_auth_state(text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.sume_auth_state(text, jsonb) to service_role;

create function sume_private.bound_session(p_user uuid, p_sid text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from sume_private.web_sessions w join auth.sessions a on a.id = w.auth_session_id and a.user_id = w.user_id
    where w.user_id = p_user and w.auth_session_id::text = p_sid and w.mode = 'active'
    and w.expires_at > statement_timestamp()
    and (w.role = 'rider' or w.last_activity > statement_timestamp() - interval '30 minutes')
    and w.role = coalesce((select role from sume_private.staff_roles where user_id = p_user), 'rider')
    and (w.role = 'rider' or exists (
      select 1 from sume_private.staff_roles sr join auth.mfa_factors f on f.id = sr.totp_factor_id
      where sr.user_id = p_user and f.user_id = sr.user_id and f.id = w.staff_factor_id
        and f.status = 'verified' and f.factor_type = 'totp' and a.factor_id = f.id
        and a.aal = 'aal2' and auth.jwt() ->> 'aal' = 'aal2'
    ))
  )
$$;
revoke all on function sume_private.bound_session(uuid, text) from public, anon, authenticated, service_role;

create or replace function sume_private.rider_id()
returns uuid language sql stable security definer set search_path = ''
as $$
  select case when jsonb_typeof(claims -> 'exp') = 'number' then
    case when (claims ->> 'exp')::numeric > extract(epoch from statement_timestamp())
      and coalesce(claims ->> 'is_anonymous', 'false') = 'false'
      and sume_private.bound_session(auth.uid(), claims ->> 'session_id')
      then auth.uid() end end
  from (select auth.jwt() as claims) as request
$$;

-- The helper stays private; remove the old anonymous-capable implementation.
alter function sume_private.submit_survey(jsonb) rename to write_authenticated_survey;
create function sume_private.submit_survey(payload jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if sume_private.rider_id() is null then
    raise exception 'A live rider account is required' using errcode = '42501';
  end if;
  perform sume_private.write_authenticated_survey(payload);
end;
$$;
revoke all on function sume_private.submit_survey(jsonb), sume_private.write_authenticated_survey(jsonb)
  from public, anon, authenticated, service_role;
alter table public.survey_responses alter column respondent_id set not null;
alter table public.survey_responses drop constraint survey_responses_respondent_id_fkey;
alter table public.survey_responses add constraint survey_responses_respondent_id_fkey
  foreign key (respondent_id) references auth.users(id) on delete cascade;

commit;
