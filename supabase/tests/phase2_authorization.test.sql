-- Run only against an approved, disposable local Supabase database.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000001', 'rider-a@example.invalid', now()),
  ('00000000-0000-4000-8000-000000000002', 'rider-b@example.invalid', null),
  ('00000000-0000-4000-8000-000000000003', 'admin@example.invalid', now()),
  ('00000000-0000-4000-8000-000000000004', 'owner@example.invalid', now());
insert into sume_private.staff_roles (user_id, role) values
  ('00000000-0000-4000-8000-000000000003', 'admin'),
  ('00000000-0000-4000-8000-000000000004', 'owner');
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at)
select ('20000000-0000-4000-8000-00000000000' || n)::uuid,
  ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'totp', 'verified', now(), now()
from generate_series(3, 4) n;
update sume_private.staff_roles set totp_factor_id =
  ('2' || substring(user_id::text, 2))::uuid
where user_id in ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000004');
insert into public.profiles (user_id, display_name) values
  ('00000000-0000-4000-8000-000000000002', 'Synthetic rider B');

insert into auth.sessions (id, user_id, aal, factor_id)
select ('10000000-0000-4000-8000-00000000000' || n)::uuid,
  ('00000000-0000-4000-8000-00000000000' || n)::uuid,
  (case when n >= 3 then 'aal2' else 'aal1' end)::auth.aal_level,
  case when n >= 3 then ('20000000-0000-4000-8000-00000000000' || n)::uuid end
from generate_series(1, 4) n;
insert into sume_private.web_sessions (id_hash, user_id, auth_session_id, role, staff_factor_id, mode, sealed, expires_at)
select repeat(n::text, 64), ('00000000-0000-4000-8000-00000000000' || n)::uuid,
  ('10000000-0000-4000-8000-00000000000' || n)::uuid,
  case n when 3 then 'admin' when 4 then 'owner' else 'rider' end,
  case when n >= 3 then ('20000000-0000-4000-8000-00000000000' || n)::uuid end,
  'active', repeat('x', 24), now() + interval '10 minutes' from generate_series(1, 4) n;

create function sume_private.phase2_test_survey()
returns jsonb language sql immutable
as $$
  select '{"category":"student","age_range":"18to24","bike_usage":"weekly",
    "ride_price":"100to200","bike_preference":"both","purpose":"school",
    "replace_transport":"partial","locations":[{"latitude":36.75123,"longitude":3.05123}]}'::jsonb
$$;
revoke all on function sume_private.phase2_test_survey() from public;

select is(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where c.relrowsecurity and (n.nspname, c.relname) in (
     ('public', 'profiles'), ('public', 'survey_responses'), ('public', 'survey_locations'),
     ('public', 'consent_records'), ('sume_private', 'staff_roles'))),
  5::bigint, 'all application tables enforce RLS'
);

set local request.jwt.claims = '{}';
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey())$$,
  '42501', null, 'even private submission rejects anonymous actors');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select public.submit_survey('{}'::jsonb)$$, '42883', null, 'public survey RPC is absent');
select throws_ok($$select * from public.survey_responses$$, '42501', null, 'visitor cannot read responses');
select throws_ok($$select * from public.survey_locations$$, '42501', null, 'visitor cannot read locations');
select throws_ok($$select * from public.consent_records$$, '42501', null, 'visitor cannot read consents');
select throws_ok($$select * from public.profiles$$, '42501', null, 'visitor cannot read profiles');
select throws_ok($$select public.current_staff_role()$$, '42501', null, 'visitor cannot call staff-role RPC');
select throws_ok($$select sume_private.submit_survey('{}'::jsonb)$$,
  '42501', null, 'visitor cannot execute the private intake helper');
select throws_ok($$select public.withdraw_consent('beta_testing')$$,
  '42501', null, 'visitor cannot call the consent RPC');
select throws_ok($$select public.sume_auth_state('identity', '{}')$$,
  '42501', null, 'visitor cannot access server session operations');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","exp":4102444800,"role":"authenticated","aal":"aal2","user_metadata":{"role":"owner"}}';
select is(public.current_staff_role(), null::text, 'user-editable role metadata does not grant staff access');
select is((select count(*) from public.survey_responses), 0::bigint, 'rider cannot see visitor submissions');
select lives_ok($$insert into public.profiles (display_name) values ('Synthetic rider A')$$, 'rider can create own profile');
select is((select count(*) from public.profiles), 1::bigint, 'rider sees only own profile');
select lives_ok($$update public.profiles set display_name = 'Updated synthetic rider'$$, 'rider can update own display name');
select is((select display_name from public.profiles), 'Updated synthetic rider'::text, 'own profile update persisted');
select throws_ok($$update public.profiles set user_id = '00000000-0000-4000-8000-000000000002'$$,
  '42501', null, 'rider cannot change profile owner');
select throws_ok($$insert into sume_private.staff_roles (user_id, role) values (auth.uid(), 'owner')$$,
  '42501', null, 'rider cannot assign a staff role');
select throws_ok($$insert into public.survey_responses default values$$,
  '42501', null, 'rider cannot write directly to survey table');
select throws_ok($$insert into public.survey_locations default values$$,
  '42501', null, 'rider cannot write directly to locations');
select throws_ok($$insert into public.consent_records default values$$,
  '42501', null, 'rider cannot fabricate consent records');
select throws_ok($$select sume_private.submit_survey('{}'::jsonb)$$,
  '42501', null, 'rider cannot execute the private intake helper');
select throws_ok($$select public.submit_survey('{}'::jsonb)$$, '42883', null, 'rider has no public intake route');
select throws_ok($$select public.sume_auth_state('create', '{}')$$,
  '42501', null, 'rider cannot create a server session via the Data API');
select throws_ok($$select public.sume_auth_rate(repeat('a',64), 99)$$,
  '42501', null, 'rider cannot call the server rate limiter');

-- Exercise validation as the trusted database role without granting intake to API roles.
reset role;
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"respondent_id":"00000000-0000-4000-8000-000000000001"}')$$,
  '22023', null, 'submitted ownership is rejected');
select throws_ok($$select sume_private.submit_survey('[]'::jsonb)$$,
  '22023', null, 'non-object payload is rejected');
select throws_ok($$select sume_private.submit_survey(null)$$,
  '22023', null, 'missing payload is rejected');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"product_updates":"true"}')$$,
  '22023', null, 'string opt-in is rejected');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"equipment":{}}')$$,
  '22023', null, 'malformed equipment is rejected');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || jsonb_build_object('suggestion', repeat('x', 12001)))$$,
  '22023', null, 'oversized payload is rejected');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() - 'category')$$,
  '23502', null, 'missing required answer is rejected');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"age_range":"under18"}')$$,
  '23514', null, 'under-18 intake is blocked pending review');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"locations":[]}')$$,
  '22023', null, 'at least one location is required');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"locations":[{"latitude":91,"longitude":0}]}')$$,
  '22023', null, 'invalid coordinates are rejected');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"locations":[{"latitude":"36","longitude":3}]}')$$,
  '22023', null, 'string coordinate is rejected');
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() ||
  '{"locations":[{"latitude":36.7511,"longitude":3.0511},{"latitude":36.7512,"longitude":3.0512}]}')$$,
  '23505', null, 'points that collide after rounding are rejected');
set local role authenticated;
select is((select count(*) from public.survey_responses), 0::bigint, 'failed child insert leaves no parent');
reset role;
select lives_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"product_updates":true}')$$,
  'trusted fixture can record one purpose for a verified synthetic rider');
set local role authenticated;
select is((select count(*) from public.survey_responses), 1::bigint, 'rider can see their new survey');
select is((select latitude from public.survey_locations), 36.751::numeric, 'location precision is reduced');
select is((select purpose from public.consent_records), 'product_updates'::text, 'only the selected purpose was recorded');
select lives_ok($$select public.withdraw_consent('product_updates')$$, 'rider can withdraw own consent');
select lives_ok($$select public.withdraw_consent('product_updates')$$, 'repeated withdrawal is safe');
select is((select count(*) from public.consent_records), 2::bigint, 'withdrawal appends exactly one event');
select is((select action from public.consent_records order by id desc limit 1), 'withdrawn'::text, 'withdrawal is the latest event');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","session_id":"10000000-0000-4000-8000-000000000002","exp":4102444800,"role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.survey_responses), 0::bigint, 'other rider cannot read survey rows');
select is((select count(*) from public.survey_locations), 0::bigint, 'other rider cannot read locations');
select is((select count(*) from public.consent_records), 0::bigint, 'other rider cannot read consent');
reset role;
select throws_ok($$select sume_private.submit_survey(sume_private.phase2_test_survey() || '{"beta_testing":true}')$$,
  '42501', null, 'unverified email cannot be used to opt in');
set local role authenticated;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","exp":4102444800,"role":"authenticated","aal":"aal1","is_anonymous":true}';
select is((select count(*) from public.profiles), 0::bigint, 'Auth anonymous users are not treated as riders');
select is((select count(*) from public.consent_records), 0::bigint, 'Auth anonymous users cannot read rider consent');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","exp":4102444800,"role":"authenticated","aal":"aal1"}';
select is(public.current_staff_role(), null::text, 'staff access requires MFA');
select is((select count(*) from public.survey_locations), 0::bigint, 'staff without MFA cannot read research locations');
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","exp":4102444800,"role":"authenticated","aal":"aal2"}';
select is(public.current_staff_role(), 'admin'::text, 'MFA-authenticated admin is recognized');
select is((select count(*) from public.survey_responses), 0::bigint, 'admin cannot read individual research');
select is((select count(*) from public.survey_locations), 0::bigint, 'admin cannot read individual locations');
select is((select count(*) from public.profiles), 0::bigint, 'admin cannot read rider profiles');
select is((select count(*) from public.consent_records), 0::bigint, 'admin cannot read rider consent');
select throws_ok($$delete from public.survey_responses$$, '42501', null, 'admin cannot delete research');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000004","session_id":"10000000-0000-4000-8000-000000000004","exp":4102444800,"role":"authenticated","aal":"aal2"}';
select is(public.current_staff_role(), 'owner'::text, 'MFA-authenticated owner is recognized');
select is((select count(*) from public.survey_responses), 0::bigint, 'owner cannot read individual research');
select throws_ok($$select sume_private.submit_survey('{}'::jsonb)$$,
  '42501', null, 'MFA owner cannot execute private intake');
select throws_ok($$update sume_private.staff_roles set role = 'owner' where role = 'admin'$$,
  '42501', null, 'owner cannot mutate roles from the browser');
select throws_ok($$select * from sume_private.staff_roles$$, '42501', null, 'owner cannot list role assignments from the browser');

reset role;
set local role service_role;
select throws_ok($$select sume_private.submit_survey('{}'::jsonb)$$,
  '42501', null, 'generic service role has no intake execution grant');
select throws_ok($$insert into public.survey_responses default values$$,
  '42501', null, 'generic service role cannot directly insert survey responses');
reset role;
delete from sume_private.staff_roles where user_id = '00000000-0000-4000-8000-000000000004';
set local role authenticated;
select is(public.current_staff_role(), null::text, 'revocation takes effect without reissuing the token');
select is((select count(*) from public.survey_responses), 0::bigint, 'revoked owner loses staff research access');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2","exp":1}';
select is((select count(*) from public.profiles), 0::bigint, 'expired claims cannot read own profile');
select is((select count(*) from public.survey_responses), 0::bigint, 'expired claims cannot read own research');
select throws_ok($$select public.withdraw_consent('product_updates')$$,
  '42501', null, 'expired claims cannot withdraw consent');
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2","exp":1}';
select is(public.current_staff_role(), null::text, 'expired MFA claims cannot prove staff status');
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","exp":"bad"}';
select is((select count(*) from public.profiles), 0::bigint, 'malformed expiry fails closed');
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.profiles), 0::bigint, 'missing expiry fails closed');
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","exp":4102444800}';
select is((select count(*) from public.profiles), 0::bigint, 'fresh Auth JWT without BFF session binding cannot read own data');

select * from finish();
rollback;
