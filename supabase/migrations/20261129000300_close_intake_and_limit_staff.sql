begin;

-- The future intake server is not provisioned. No API role can submit today.
drop function if exists public.submit_survey(jsonb);
revoke execute on function sume_private.submit_survey(jsonb)
  from public, anon, authenticated, service_role;
revoke all on public.profiles, sume_private.staff_roles, public.survey_responses,
  public.survey_locations, public.consent_records from service_role;
revoke all on sequence public.consent_records_id_seq from service_role;
revoke execute on function public.current_staff_role(), public.withdraw_consent(text),
  sume_private.rider_id(), sume_private.staff_role(), sume_private.withdraw_consent(text) from service_role;
revoke usage on schema sume_private from anon;
revoke execute on function sume_private.rider_id() from anon;

-- In addition to gateway verification, fail closed on missing, malformed,
-- or expired claims. PostgREST's JWT clock skew must not grant row access.
create or replace function sume_private.rider_id()
returns uuid
language sql stable
set search_path = ''
as $$
  select case
    when jsonb_typeof(claims -> 'exp') = 'number' then
      case when (claims ->> 'exp')::numeric > extract(epoch from statement_timestamp())
        and coalesce(claims ->> 'is_anonymous', 'false') = 'false'
        then auth.uid() end
  end
  from (select auth.jwt() as claims) as request
$$;

-- Staff will get approved aggregate metrics, not other people's raw rows.
drop policy if exists survey_select_self_or_staff on public.survey_responses;
create policy survey_select_self on public.survey_responses for select to authenticated
  using (respondent_id = (select sume_private.rider_id()));

commit;
