begin;

grant usage on schema sume_private to authenticated;

create function sume_private.rider_id()
returns uuid
language sql stable
set search_path = ''
as $$
  select case when coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true'
    then auth.uid() end
$$;
revoke all on function sume_private.rider_id() from public, anon, authenticated;
grant execute on function sume_private.rider_id() to authenticated;

create function sume_private.staff_role()
returns text
language sql stable security definer
set search_path = ''
as $$
  select role
  from sume_private.staff_roles
  where user_id = sume_private.rider_id() and auth.jwt() ->> 'aal' = 'aal2'
$$;
revoke all on function sume_private.staff_role() from public, anon, authenticated;
grant execute on function sume_private.staff_role() to authenticated;

create function public.current_staff_role()
returns text
language sql stable security invoker
set search_path = ''
as $$ select sume_private.staff_role() $$;
revoke all on function public.current_staff_role() from public, anon, authenticated;
grant execute on function public.current_staff_role() to authenticated;

grant select on public.profiles, public.survey_responses, public.survey_locations,
  public.consent_records to authenticated;
grant insert (display_name), update (display_name) on public.profiles to authenticated;

create policy profiles_select_self on public.profiles for select to authenticated
  using (user_id = (select sume_private.rider_id()));
create policy profiles_insert_self on public.profiles for insert to authenticated
  with check (user_id = (select sume_private.rider_id()));
create policy profiles_update_self on public.profiles for update to authenticated
  using (user_id = (select sume_private.rider_id()))
  with check (user_id = (select sume_private.rider_id()));

create policy locations_select_via_response on public.survey_locations for select to authenticated
  using (exists (select 1 from public.survey_responses r where r.id = survey_locations.response_id));
create policy consent_select_self on public.consent_records for select to authenticated
  using (user_id = (select sume_private.rider_id()));

-- Narrow, atomic write: no client role can insert directly into the three tables.
create function sume_private.submit_survey(payload jsonb)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  actor uuid := sume_private.rider_id();
  response uuid;
  point jsonb;
  point_index smallint := 0;
  latitude numeric;
  longitude numeric;
  selected_equipment text[];
  wants_beta boolean;
  wants_updates boolean;
begin
  if payload is null or jsonb_typeof(payload) <> 'object' or octet_length(payload::text) > 12000 then
    raise exception 'Invalid survey payload' using errcode = '22023';
  end if;
  if payload - array[
    'category', 'age_range', 'bike_usage', 'ride_price', 'bike_preference',
    'equipment', 'equipment_other', 'purpose', 'replace_transport', 'suggestion',
    'locations', 'beta_testing', 'product_updates'
  ] <> '{}'::jsonb then
    raise exception 'Unknown survey field' using errcode = '22023';
  end if;
  if coalesce(jsonb_typeof(payload -> 'locations'), '') <> 'array'
    or coalesce(jsonb_typeof(payload -> 'equipment'), 'array') <> 'array'
    or coalesce(jsonb_typeof(payload -> 'equipment_other'), 'string') <> 'string'
    or coalesce(jsonb_typeof(payload -> 'suggestion'), 'string') <> 'string'
    or coalesce(jsonb_typeof(payload -> 'beta_testing'), 'boolean') <> 'boolean'
    or coalesce(jsonb_typeof(payload -> 'product_updates'), 'boolean') <> 'boolean' then
    raise exception 'Invalid survey field type' using errcode = '22023';
  end if;
  if jsonb_array_length(payload -> 'locations') not between 1 and 8
    or coalesce(jsonb_array_length(payload -> 'equipment'), 0) > 3 then
    raise exception 'Invalid number of survey selections' using errcode = '22023';
  end if;

  wants_beta := coalesce((payload ->> 'beta_testing')::boolean, false);
  wants_updates := coalesce((payload ->> 'product_updates')::boolean, false);
  if wants_beta or wants_updates then
    if actor is null or not exists (
      select 1 from auth.users
      where id = actor and email is not null and email_confirmed_at is not null
    ) then
      raise exception 'A verified account is required for opt-in' using errcode = '42501';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('sume-consent:' || actor::text, 0));
  end if;

  selected_equipment := array(select distinct value from jsonb_array_elements_text(payload -> 'equipment'));
  insert into public.survey_responses (
    respondent_id, category, age_range, bike_usage, ride_price, bike_preference,
    equipment, equipment_other, purpose, replace_transport, suggestion
  ) values (
    actor, payload ->> 'category', payload ->> 'age_range', payload ->> 'bike_usage',
    payload ->> 'ride_price', payload ->> 'bike_preference', selected_equipment,
    nullif(btrim(payload ->> 'equipment_other'), ''), payload ->> 'purpose',
    payload ->> 'replace_transport', nullif(btrim(payload ->> 'suggestion'), '')
  ) returning id into response;

  for point in select value from jsonb_array_elements(payload -> 'locations') loop
    if jsonb_typeof(point) <> 'object' or point - array['latitude', 'longitude'] <> '{}'::jsonb
      or coalesce(jsonb_typeof(point -> 'latitude'), '') <> 'number'
      or coalesce(jsonb_typeof(point -> 'longitude'), '') <> 'number' then
      raise exception 'Invalid survey location' using errcode = '22023';
    end if;
    latitude := (point ->> 'latitude')::numeric;
    longitude := (point ->> 'longitude')::numeric;
    if latitude not between -90 and 90 or longitude not between -180 and 180 then
      raise exception 'Survey location is out of bounds' using errcode = '22023';
    end if;
    point_index := point_index + 1;
    insert into public.survey_locations (response_id, position, latitude, longitude)
      values (response, point_index, round(latitude, 3), round(longitude, 3));
  end loop;

  insert into public.consent_records (user_id, response_id, purpose, action, notice_version)
    select actor, response, purpose, 'granted', 'survey-v1'
    from (values ('beta_testing', wants_beta), ('product_updates', wants_updates)) as choices(purpose, opted_in)
    where opted_in;
end;
$$;
revoke all on function sume_private.submit_survey(jsonb) from public, anon, authenticated, service_role;

create function sume_private.withdraw_consent(consent_purpose text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  actor uuid := sume_private.rider_id();
begin
  if actor is null then
    raise exception 'Sign in to withdraw consent' using errcode = '42501';
  end if;
  if consent_purpose is null or consent_purpose not in ('beta_testing', 'product_updates') then
    raise exception 'Invalid consent purpose' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('sume-consent:' || actor::text, 0));
  if (select action from public.consent_records
      where user_id = actor and purpose = consent_purpose order by id desc limit 1) = 'granted' then
    insert into public.consent_records (user_id, purpose, action, notice_version)
      values (actor, consent_purpose, 'withdrawn', 'withdrawal-v1');
  end if;
end;
$$;
revoke all on function sume_private.withdraw_consent(text) from public, anon, authenticated;
grant execute on function sume_private.withdraw_consent(text) to authenticated;

create function public.withdraw_consent(consent_purpose text)
returns void
language sql security invoker
set search_path = ''
as $$ select sume_private.withdraw_consent(consent_purpose) $$;
revoke all on function public.withdraw_consent(text) from public, anon, authenticated;
grant execute on function public.withdraw_consent(text) to authenticated;

commit;
