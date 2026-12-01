-- Consolidated final RPC and trigger-function definitions.

create or replace function public.handle_auth_user_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, notification_preferences)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), nullif(trim(new.raw_user_meta_data ->> 'name'), ''), nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), nullif(split_part(new.email, '@', 1), ''), 'Member'), new.email,
    jsonb_build_object('global', true, 'categories', jsonb_build_object('notices', true, 'mealReminders', true)))
  on conflict (id) do update set email = excluded.email, updated_at = now();
  return new;
end;
$$;

create or replace function public.current_mess_id()
returns uuid language sql stable security definer set search_path = public
as $$ select mess_id from public.profiles where id = auth.uid() $$;

create or replace function public.current_mess_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_current_mess_manager()
returns boolean language sql stable security definer set search_path = public
as $$ select role = 'manager' from public.profiles where id = auth.uid() $$;

create or replace function public.has_mess_role(allowed_roles text[])
returns boolean language sql stable security definer set search_path = public
as $$ select public.current_mess_role() = any(allowed_roles) $$;

create or replace function public.prevent_member_history_cascade_delete()
returns trigger language plpgsql set search_path = public
as $$
begin
  if exists (select 1 from public.meal_logs where member_id = old.id)
     or exists (select 1 from public.cycle_deposits where member_id = old.id) then
    raise exception 'Members with meal or deposit history must be archived, not deleted';
  end if;
  return old;
end;
$$;

create or replace function public.set_member_joined_at_on_restore()
returns trigger language plpgsql set search_path = public
as $$
declare active_cycle_started_at timestamptz;
begin
  if old.deleted_at is not null and new.deleted_at is null then
    select c.started_at into active_cycle_started_at
    from public.cycles c
    where c.mess_id = new.mess_id and c.status = 'active' and c.deleted_at is null
    order by c.started_at desc
    limit 1;

    if active_cycle_started_at is not null
      and old.deleted_at > active_cycle_started_at
      and old.joined_at <= active_cycle_started_at then
      -- The member was active from this cycle's start before being removed.
      -- Keep that baseline when restored during the same cycle.
      new.joined_at := old.joined_at;
    else
      -- The old membership ended before this cycle, or began mid-cycle.
      new.joined_at := now();
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.reset_member_join_dates_on_cycle_start()
returns trigger language plpgsql set search_path = public
as $$
begin
  if new.status = 'active' and new.mess_id is not null then
    update public.members
    set joined_at = greatest(new.started_at, coalesce(created_at, new.started_at))
    where mess_id = new.mess_id and deleted_at is null;
  end if;
  return new;
end;
$$;

create or replace function public.create_mess(mess_name text)
returns public.messes language plpgsql security definer set search_path = public
as $$
declare
  new_mess public.messes;
  creator_profile public.profiles;
begin
  if auth.uid() is null then raise exception 'Authentication is required to create a mess'; end if;
  select * into creator_profile from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'Profile not found'; end if;
  if creator_profile.mess_id is not null then raise exception 'Your account already belongs to a mess'; end if;
  if nullif(trim(mess_name), '') is null then raise exception 'Mess name is required'; end if;

  insert into public.messes (name, creator_id)
  values (trim(mess_name), auth.uid())
  returning * into new_mess;

  update public.profiles
  set mess_id = new_mess.id, role = 'manager', updated_at = now()
  where id = auth.uid();

  -- Make the creator a linked roster member so manager dashboards, meal-off
  -- requests, and future manager transfers can resolve their member identity.
  insert into public.members (name, avatar, user_id, mess_id, profile_id, sort_order)
  values (
    creator_profile.full_name,
    upper(substr(creator_profile.full_name, 1, 2)),
    auth.uid(),
    new_mess.id,
    auth.uid(),
    0
  );

  return new_mess;
end;
$$;
-- Retired legacy data migration functions
drop function if exists public.has_legacy_data();
drop function if exists public.migrate_legacy_data(text);

create or replace function public.guard_member_profile_link()
returns trigger language plpgsql security definer set search_path = public
as $$
declare self_claim boolean;
begin
  if new.profile_id is distinct from old.profile_id then
    self_claim := new.profile_id = auth.uid() and old.profile_id is null and exists (select 1 from public.profiles where id = auth.uid() and mess_id is null);
    if not public.is_current_mess_manager() and not self_claim then raise exception 'Only a mess manager can link member profiles'; end if;
    if new.profile_id is not null and not exists (select 1 from public.profiles where id = new.profile_id and mess_id = old.mess_id) and not self_claim then raise exception 'Profile must belong to this mess'; end if;
  end if;
  return new;
end;
$$;

create or replace function public.link_member_profile(member_id_input uuid, profile_id_input uuid)
returns public.members language plpgsql security definer set search_path = public
as $$
declare linked_member public.members;
begin
  if not public.is_current_mess_manager() then raise exception 'Only a mess manager can link member profiles'; end if;
  update public.members set profile_id = profile_id_input where id = member_id_input and mess_id = public.current_mess_id() returning * into linked_member;
  if not found then raise exception 'Member was not found in your mess'; end if;
  return linked_member;
end;
$$;

create or replace function public.set_mess_role(profile_id_input uuid, role_input text)
returns public.profiles language plpgsql security definer set search_path = public
as $$
declare updated_profile public.profiles;
begin
  if not public.is_current_mess_manager() then raise exception 'Only a manager can change roles'; end if;
  if role_input not in ('member', 'coordinator') then raise exception 'Role must be member or coordinator'; end if;
  update public.profiles set role = role_input, updated_at = now() where id = profile_id_input and mess_id = public.current_mess_id() returning * into updated_profile;
  if not found then raise exception 'Profile is not a member of this mess'; end if;
  return updated_profile;
end;
$$;

create or replace function public.update_mess_settings(mess_name text)
returns public.messes language plpgsql security definer set search_path = public
as $$
declare updated_mess public.messes;
begin
  if not public.is_current_mess_manager() then raise exception 'Only a manager can edit mess settings'; end if;
  if nullif(trim(mess_name), '') is null then raise exception 'Mess name is required'; end if;
  update public.messes set name = trim(mess_name), updated_at = now() where id = public.current_mess_id() returning * into updated_mess;
  return updated_mess;
end;
$$;

create or replace function public.delete_current_mess()
returns void language plpgsql security definer set search_path = public
as $$
declare target_mess_id uuid := public.current_mess_id();
begin
  if not public.is_current_mess_manager() then raise exception 'Only a manager can delete a mess'; end if;
  if target_mess_id is null then raise exception 'No active mess'; end if;
  delete from public.member_invites where mess_id = target_mess_id;
  delete from public.meal_off_requests where mess_id = target_mess_id;
  delete from public.notification_deliveries where mess_id = target_mess_id;
  delete from public.push_subscriptions where mess_id = target_mess_id;
  delete from public.notices where mess_id = target_mess_id;
  delete from public.share_links where mess_id = target_mess_id;
  delete from public.changelog_entries where mess_id = target_mess_id;
  delete from public.cycle_deposits where mess_id = target_mess_id;
  delete from public.meal_logs where mess_id = target_mess_id;
  delete from public.expenses where mess_id = target_mess_id;
  delete from public.cycles where mess_id = target_mess_id;
  delete from public.members where mess_id = target_mess_id;
  update public.profiles set mess_id = null, role = 'member', updated_at = now() where mess_id = target_mess_id;
  delete from public.messes where id = target_mess_id;
end;
$$;

create or replace function public.update_user_profile(name_input text, picture_url_input text default null)
returns public.profiles language plpgsql security definer set search_path = public
as $$
declare updated_profile public.profiles; trimmed_name text;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  trimmed_name := nullif(trim(name_input), '');
  if trimmed_name is null then raise exception 'Name cannot be empty'; end if;
  update public.profiles set full_name = trimmed_name, picture_url = nullif(trim(picture_url_input), ''), updated_at = now() where id = auth.uid() returning * into updated_profile;
  if updated_profile.id is null then raise exception 'Profile not found'; end if;
  return updated_profile;
end;
$$;

-- The client updates notification preferences through the profiles table.
drop function if exists public.get_notification_preferences();
drop function if exists public.update_notification_preferences(time);

create or replace function public.member_invite_status(invite public.member_invites)
returns text language sql stable
as $$ select case when invite.revoked_at is not null then 'revoked' when invite.claimed_at is not null then 'used' when invite.expires_at <= now() then 'expired' else 'active' end $$;

create or replace function public.create_member_invite(target_member_id_input uuid default null)
returns public.member_invites language plpgsql security definer set search_path = public
as $$
declare created_invite public.member_invites; current_mess uuid := public.current_mess_id();
begin
  if not public.is_current_mess_manager() then raise exception 'Only a manager can create member invite links'; end if;
  if target_member_id_input is not null and not exists (select 1 from public.members where id = target_member_id_input and mess_id = current_mess and profile_id is null and deleted_at is null) then raise exception 'Choose an active offline member in your mess'; end if;
  insert into public.member_invites (mess_id, target_member_id, created_by_profile_id) values (current_mess, target_member_id_input, auth.uid()) returning * into created_invite;
  return created_invite;
end;
$$;

create or replace function public.list_member_invites()
returns table(id uuid, target_member_id uuid, target_member_name text, expires_at timestamptz, created_at timestamptz, claimed_at timestamptz, revoked_at timestamptz, status text)
language sql stable security definer set search_path = public
as $$ select i.id, i.target_member_id, m.name, i.expires_at, i.created_at, i.claimed_at, i.revoked_at, public.member_invite_status(i) from public.member_invites i left join public.members m on m.id = i.target_member_id where i.mess_id = public.current_mess_id() and public.is_current_mess_manager() order by i.created_at desc $$;

create or replace function public.revoke_member_invite(invite_id_input uuid)
returns public.member_invites language plpgsql security definer set search_path = public
as $$
declare revoked_invite public.member_invites;
begin
  if not public.is_current_mess_manager() then raise exception 'Only a manager can revoke member invite links'; end if;
  update public.member_invites set revoked_at = now() where id = invite_id_input and mess_id = public.current_mess_id() and revoked_at is null and claimed_at is null and expires_at > now() returning * into revoked_invite;
  if not found then raise exception 'This active invite link was not found'; end if;
  return revoked_invite;
end;
$$;

drop function if exists public.get_member_invite_preview(uuid);

create or replace function public.get_member_invite_preview(invite_token text)
returns table(mess_name text, target_member_name text, expires_at timestamptz, status text)
language plpgsql stable security definer set search_path = public
as $$
declare invite_id uuid;
begin
  begin
    invite_id := invite_token::uuid;
  exception when invalid_text_representation then
    return;
  end;

  return query
    select mess.name, member.name, i.expires_at, public.member_invite_status(i)
    from public.member_invites i
    join public.messes mess on mess.id = i.mess_id
    left join public.members member on member.id = i.target_member_id
    where i.id = invite_id;
end;
$$;

create or replace function public.accept_member_invite(invite_token uuid)
returns public.members language plpgsql security definer set search_path = public
as $$
declare invite_row public.member_invites; profile_row public.profiles; accepted_member public.members; next_sort_order integer;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  select * into invite_row from public.member_invites where id = invite_token for update;
  if not found then raise exception 'This invite link was not found'; end if;
  if invite_row.revoked_at is not null then raise exception 'This invite link has been revoked'; end if;
  if invite_row.expires_at <= now() then raise exception 'This invite link has expired'; end if;
  if invite_row.claimed_at is not null then raise exception 'This invite link has already been used'; end if;
  select * into profile_row from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'Your profile is not ready yet. Please try again.'; end if;
  if profile_row.mess_id is not null then raise exception 'Your account already belongs to a mess'; end if;
  if invite_row.target_member_id is not null then
    update public.members set profile_id = auth.uid(), user_id = auth.uid() where id = invite_row.target_member_id and mess_id = invite_row.mess_id and profile_id is null and deleted_at is null returning * into accepted_member;
    if not found then raise exception 'The offline member for this invite is no longer available'; end if;
  else
    select coalesce(max(sort_order), -1) + 1 into next_sort_order from public.members where mess_id = invite_row.mess_id;
    insert into public.members (name, avatar, user_id, mess_id, profile_id, sort_order) values (profile_row.full_name, upper(substr(profile_row.full_name, 1, 2)), auth.uid(), invite_row.mess_id, auth.uid(), next_sort_order) returning * into accepted_member;
  end if;
  update public.profiles set mess_id = invite_row.mess_id, role = 'member', updated_at = now() where id = auth.uid();
  update public.member_invites set claimed_by_profile_id = auth.uid(), claimed_at = now() where id = invite_row.id;
  return accepted_member;
end;
$$;

create or replace function public.start_new_cycle(
  cycle_name_input text,
  started_at_input timestamptz default now(),
  pending_cycle_id_input uuid default null,
  carry_forwards_input jsonb default '[]'::jsonb
)
returns public.cycles language plpgsql security definer set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  new_cycle public.cycles;
  pending_cycle public.cycles;
  carry_item jsonb;
  carry_member_id uuid;
  carry_member_name text;
  carry_amount numeric;
  mess_utility_split_policy text;
  previous_balance numeric;
  deposit_id uuid;
  processed_members uuid[] := '{}'::uuid[];
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  if current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can start a cycle';
  end if;
  if nullif(trim(cycle_name_input), '') is null then raise exception 'Cycle name is required'; end if;
  if carry_forwards_input is null or jsonb_typeof(carry_forwards_input) <> 'array' then
    raise exception 'Carry-forwards must be an array';
  end if;

  -- Serialize cycle creation for this mess before checking the active cycle.
  perform 1 from public.messes where id = current_mess for update;
  if not found then raise exception 'Mess not found'; end if;
  select utility_split_policy into mess_utility_split_policy
  from public.messes where id = current_mess;
  select * into new_cycle from public.cycles
  where mess_id = current_mess and status = 'active'
  for update;
  if found then
    -- A retry after a lost response returns the cycle already committed by this operation.
    if lower(new_cycle.name) = lower(trim(cycle_name_input)) then return new_cycle; end if;
    raise exception 'Close the current active cycle before starting another one';
  end if;

  if pending_cycle_id_input is not null then
    select * into pending_cycle
    from public.cycles
    where id = pending_cycle_id_input and mess_id = current_mess and status = 'pending'
    for update;
    if not found then raise exception 'Pending cycle was not found in your mess'; end if;
  elsif jsonb_array_length(carry_forwards_input) > 0 then
    raise exception 'A pending cycle is required for carry-forwards';
  end if;

  insert into public.cycles (name, status, user_id, mess_id, started_at, utility_split_policy)
  values (trim(cycle_name_input), 'active', auth.uid(), current_mess, coalesce(started_at_input, now()), mess_utility_split_policy)
  returning * into new_cycle;

  -- Freeze the current roster's membership baseline to this cycle's start.
  -- The previous cycle already has its own member snapshot, so this does not
  -- rewrite historical settlement dates.
  update public.members
  set joined_at = new_cycle.started_at
  where mess_id = current_mess and deleted_at is null;

  for carry_item in select value from jsonb_array_elements(carry_forwards_input)
  loop
    if jsonb_typeof(carry_item) is distinct from 'object'
      or jsonb_typeof(carry_item -> 'memberId') is distinct from 'string'
      or jsonb_typeof(carry_item -> 'amount') is distinct from 'number' then
      raise exception 'Each carry-forward must include a memberId and numeric amount';
    end if;

    begin
      carry_member_id := (carry_item ->> 'memberId')::uuid;
      carry_amount := round((carry_item ->> 'amount')::numeric, 2);
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'Carry-forward member or amount is invalid';
    end;

    -- Positive values are member credits; negative values are opening dues.
    if carry_amount = 0 then raise exception 'Carry-forward amounts cannot be zero'; end if;
    if carry_member_id = any(processed_members) then raise exception 'A member can only have one carry-forward'; end if;
    processed_members := array_append(processed_members, carry_member_id);

    select name into carry_member_name
    from public.members
    where id = carry_member_id and mess_id = current_mess;
    if not found then raise exception 'Carry-forward member was not found in your mess'; end if;

    select coalesce(sum(amount), 0) into previous_balance
    from public.cycle_deposits
    where mess_id = current_mess and cycle_id = pending_cycle.id and member_id = carry_member_id;
    -- Reverse the signed balance in the pending cycle, then preserve its sign in the new cycle.
    insert into public.cycle_deposits (user_id, mess_id, cycle_id, member_id, amount, kind, note)
    values (auth.uid(), current_mess, pending_cycle.id, carry_member_id, -carry_amount, 'carry_forward',
      'Carry-forward correction — balance moved to next cycle')
    returning id into deposit_id;

    insert into public.cycle_deposits (user_id, mess_id, cycle_id, member_id, amount, kind, note)
    values (auth.uid(), current_mess, new_cycle.id, carry_member_id, carry_amount, 'carry_forward',
      'Carry-forward from ' || pending_cycle.name)
    returning id into deposit_id;
  end loop;

  return new_cycle;
end;
$$;

create or replace function public.update_mess_preferences(
  timezone_input text,
  utility_split_policy_input text
)
returns public.messes
language plpgsql
security definer
set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  updated_mess public.messes;
begin
  if auth.uid() is null or current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can update mess settings';
  end if;
  if not exists (select 1 from pg_timezone_names where name = timezone_input) then
    raise exception 'Choose a valid IANA time zone';
  end if;
  if utility_split_policy_input not in ('equal', 'prorated') then
    raise exception 'Utility split policy must be equal or prorated';
  end if;

  update public.messes
  set timezone = timezone_input,
      utility_split_policy = utility_split_policy_input,
      updated_at = now()
  where id = current_mess
  returning * into updated_mess;
  if not found then raise exception 'Mess not found'; end if;

  -- The current policy applies immediately to the open cycle. Closed and
  -- pending cycles retain their saved policy for historical calculations.
  update public.cycles
  set utility_split_policy = utility_split_policy_input
  where mess_id = current_mess
    and status = 'active';

  return updated_mess;
end;
$$;

revoke all on function public.update_mess_preferences(text, text) from public, anon;
grant execute on function public.update_mess_preferences(text, text) to authenticated;

create or replace function public.post_notice(
  content_input text,
  expires_at_input timestamptz,
  title_input text default null
)
returns public.notices language plpgsql security definer set search_path = public
as $$
declare
  current_profile public.profiles;
  created_notice public.notices;
  effective_title text := coalesce(nullif(trim(title_input), ''), 'Notice');
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  select * into current_profile from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'Profile not found'; end if;
  if nullif(trim(content_input), '') is null then raise exception 'Notice content is required'; end if;
  if expires_at_input is null or expires_at_input <= now() then raise exception 'Notice expiry must be in the future'; end if;

  if current_profile.mess_id is not null then
    if not public.has_mess_role(array['manager', 'coordinator']) then
      raise exception 'Only mess managers and coordinators can post notices';
    end if;
    perform 1 from public.messes where id = current_profile.mess_id for update;
    if not found then raise exception 'Mess not found'; end if;
    update public.notices set expires_at = now()
    where mess_id = current_profile.mess_id and expires_at > now();
  else
    update public.notices set expires_at = now()
    where mess_id is null and user_id = auth.uid() and expires_at > now();
  end if;

  insert into public.notices (user_id, profile_id, mess_id, title, content, expires_at)
  values (auth.uid(), auth.uid(), current_profile.mess_id, effective_title, trim(content_input), expires_at_input)
  returning * into created_notice;
  return created_notice;
end;
$$;

create or replace function public.mark_cycle_closed(cycle_id_input uuid)
returns public.cycles language plpgsql security definer set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  closed_cycle public.cycles;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  if current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can finalize a cycle';
  end if;
  perform 1 from public.messes where id = current_mess for update;
  if not found then raise exception 'Mess not found'; end if;

  update public.cycles
  set status = 'closed', finalized_at = now()
  where id = cycle_id_input and mess_id = current_mess and status = 'pending'
  returning * into closed_cycle;
  if not found then raise exception 'Pending cycle was not found in your mess'; end if;

  delete from public.changelog_entries
  where cycle_id = cycle_id_input and mess_id = current_mess;
  return closed_cycle;
end;
$$;

create or replace function public.reorder_mess_members(member_ids_input uuid[])
returns void language plpgsql security definer set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  active_member_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  if current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can reorder members';
  end if;
  perform 1 from public.messes where id = current_mess for update;
  if not found then raise exception 'Mess not found'; end if;

  select count(*) into active_member_count
  from public.members where mess_id = current_mess and deleted_at is null;
  if member_ids_input is null
     or cardinality(member_ids_input) <> active_member_count
     or cardinality(member_ids_input) <> (select count(distinct input.member_id) from unnest(member_ids_input) as input(member_id)) then
    raise exception 'Member order must contain every active member exactly once';
  end if;
  if exists (
    select 1
    from unnest(member_ids_input) as input(member_id)
    left join public.members m on m.id = input.member_id and m.mess_id = current_mess and m.deleted_at is null
    where m.id is null
  ) then
    raise exception 'Member order contains a member outside your mess';
  end if;

  update public.members m
  set sort_order = ordered.ordinality - 1
  from unnest(member_ids_input) with ordinality as ordered(member_id, ordinality)
  where m.id = ordered.member_id and m.mess_id = current_mess and m.deleted_at is null;
end;
$$;

-- The old code-based join path was retired by the latest migration.
drop function if exists public.join_mess(text);

-- ── remove_mess_member ─────────────────────────────────────────────────────────
-- Called by the manager when removing a member from the roster.
-- Soft-deletes the member row AND clears the linked profile's mess_id/role
-- so RLS immediately revokes access.
create or replace function public.remove_mess_member(member_id_input uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  target_profile_id uuid;
  has_history boolean;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  if current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can remove members';
  end if;

  -- Look up the member and lock the row.
  select m.profile_id into target_profile_id
  from public.members m
  where m.id = member_id_input and m.mess_id = current_mess and m.deleted_at is null
  for update;
  if not found then raise exception 'Member was not found in your mess'; end if;

  -- A manager cannot remove themselves through this RPC.
  if target_profile_id = auth.uid() then
    raise exception 'You cannot remove yourself. Use "Leave Mess" or "Transfer Manager" instead.';
  end if;

  -- Check for meal or deposit history.
  has_history := exists (select 1 from public.meal_logs where member_id = member_id_input)
              or exists (select 1 from public.cycle_deposits where member_id = member_id_input);

  -- Soft-delete the member roster row.
  update public.members
  set deleted_at = now(),
      delete_expires_at = case when has_history then null else now() + interval '10 seconds' end
  where id = member_id_input and mess_id = current_mess and deleted_at is null;

  -- Clear the linked profile's mess association so RLS cuts off access.
  if target_profile_id is not null then
    update public.profiles
    set mess_id = null, role = 'member', updated_at = now()
    where id = target_profile_id and mess_id = current_mess;
  end if;
end;
$$;

-- Restore a removed member and reattach its retained profile link atomically.
create or replace function public.restore_mess_member(member_id_input uuid)
returns public.members language plpgsql security definer set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  target_member public.members;
  linked_profile_mess uuid;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  if current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can restore members';
  end if;

  select * into target_member
  from public.members
  where id = member_id_input and mess_id = current_mess
  for update;
  if not found then raise exception 'Member was not found in your mess'; end if;
  if target_member.deleted_at is null then return target_member; end if;
  if target_member.delete_expires_at is not null and target_member.delete_expires_at <= now() then
    raise exception 'The restore period for this member has expired';
  end if;

  if target_member.profile_id is not null then
    select mess_id into linked_profile_mess
    from public.profiles
    where id = target_member.profile_id
    for update;
    if not found then raise exception 'The linked user profile could not be found'; end if;
    if linked_profile_mess is not null and linked_profile_mess <> current_mess then
      raise exception 'This user has already joined another mess';
    end if;

    update public.profiles
    set mess_id = current_mess, role = 'member', updated_at = now()
    where id = target_member.profile_id;
  end if;

  update public.members
  set deleted_at = null, delete_expires_at = null
  where id = member_id_input and mess_id = current_mess
  returning * into target_member;

  return target_member;
end;
$$;

-- Allows a non-manager member to voluntarily leave the mess.
-- Soft-deletes their member row and clears their profile's mess_id.
create or replace function public.leave_mess()
returns void language plpgsql security definer set search_path = public
as $$
declare
  current_mess uuid;
  caller_role text;
  member_row public.members;
  has_history boolean;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;

  select mess_id, role into current_mess, caller_role
  from public.profiles where id = auth.uid() for update;
  if current_mess is null then raise exception 'You are not in a mess'; end if;
  if caller_role = 'manager' then
    raise exception 'Managers must transfer management before leaving. Use "Transfer Manager" first.';
  end if;

  -- Soft-delete the member roster row linked to this profile.
  select * into member_row
  from public.members
  where profile_id = auth.uid() and mess_id = current_mess and deleted_at is null
  for update;

  if found then
    has_history := exists (select 1 from public.meal_logs where member_id = member_row.id)
                or exists (select 1 from public.cycle_deposits where member_id = member_row.id);

    update public.members
    set deleted_at = now(),
        delete_expires_at = case when has_history then null else now() + interval '10 seconds' end
    where id = member_row.id;
  end if;

  -- Clear profile association.
  update public.profiles
  set mess_id = null, role = 'member', updated_at = now()
  where id = auth.uid();
end;
$$;

-- ── transfer_manager ───────────────────────────────────────────────────────────
-- Transfers the manager role to another linked profile in the same mess.
-- The caller is demoted to a regular member and their profile stays in the mess.
create or replace function public.transfer_manager(new_manager_profile_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  if current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only the current manager can transfer management';
  end if;
  if new_manager_profile_id = auth.uid() then
    raise exception 'You are already the manager';
  end if;

  -- Verify the target profile belongs to this mess and has a linked member row.
  if not exists (
    select 1 from public.profiles p
    join public.members m on m.profile_id = p.id and m.mess_id = current_mess and m.deleted_at is null
    where p.id = new_manager_profile_id and p.mess_id = current_mess
  ) then
    raise exception 'The target profile is not a linked member of this mess';
  end if;

  -- Promote the new manager.
  update public.profiles
  set role = 'manager', updated_at = now()
  where id = new_manager_profile_id and mess_id = current_mess;

  -- Update mess creator_id to the new manager.
  update public.messes
  set creator_id = new_manager_profile_id, updated_at = now()
  where id = current_mess;

  -- Demote the current manager to a regular member.
  update public.profiles
  set role = 'member', updated_at = now()
  where id = auth.uid();
end;
$$;

-- ── delete_user_account ────────────────────────────────────────────────────────
-- Permanently deletes the authenticated user's account from auth.users.
-- 1. If caller is manager of a mess that has other members/profiles:
--    raises an exception instructing them to transfer management or delete the mess first.
-- 2. If caller is manager and the only person in the mess:
--    completely removes the mess and all associated records.
-- 3. If caller is a non-manager member in a mess:
--    soft-deletes their roster row (with 10-second grace if no history) and unlinks profile.
-- 4. Removes user's push subscriptions and deletes the row from auth.users,
--    which cascades to public.profiles. Historical logs have user_id set to null.
create or replace function public.delete_user_account()
returns void language plpgsql security definer set search_path = public, auth
as $$
declare
  caller_uid uuid := auth.uid();
  caller_mess_id uuid;
  caller_role text;
  other_members_count integer;
  member_row public.members;
  has_history boolean;
begin
  if caller_uid is null then
    raise exception 'Authentication is required';
  end if;

  -- Read caller's mess association and role
  select mess_id, role into caller_mess_id, caller_role
  from public.profiles
  where id = caller_uid;

  if caller_mess_id is not null then
    if caller_role = 'manager' then
      -- Count other profiles or active member rows in this mess
      select count(*) into other_members_count
      from (
        select id from public.profiles
        where mess_id = caller_mess_id and id <> caller_uid
        union
        select id from public.members
        where mess_id = caller_mess_id and deleted_at is null and (profile_id is null or profile_id <> caller_uid)
      ) sub;

      if other_members_count > 0 then
        raise exception 'You are the manager of an active mess with other members. Please transfer management or delete the mess before deleting your account.';
      else
        -- Sole member: wipe the mess cleanly
        delete from public.member_invites where mess_id = caller_mess_id;
        delete from public.meal_off_requests where mess_id = caller_mess_id;
        delete from public.notification_deliveries where mess_id = caller_mess_id;
        delete from public.push_subscriptions where mess_id = caller_mess_id;
        delete from public.notices where mess_id = caller_mess_id;
        delete from public.share_links where mess_id = caller_mess_id;
        delete from public.changelog_entries where mess_id = caller_mess_id;
        delete from public.cycle_deposits where mess_id = caller_mess_id;
        delete from public.meal_logs where mess_id = caller_mess_id;
        delete from public.expenses where mess_id = caller_mess_id;
        delete from public.cycles where mess_id = caller_mess_id;
        delete from public.members where mess_id = caller_mess_id;
        update public.profiles set mess_id = null, role = 'member', updated_at = now() where mess_id = caller_mess_id;
        delete from public.messes where id = caller_mess_id;
      end if;
    else
      -- Regular member: soft-delete their member row if linked
      select * into member_row
      from public.members
      where profile_id = caller_uid and mess_id = caller_mess_id and deleted_at is null
      for update;

      if found then
        has_history := exists (select 1 from public.meal_logs where member_id = member_row.id)
                    or exists (select 1 from public.cycle_deposits where member_id = member_row.id);

        update public.members
        set deleted_at = now(),
            delete_expires_at = case when has_history then null else now() + interval '10 seconds' end,
            profile_id = null
        where id = member_row.id;
      end if;
    end if;
  end if;

  -- Delete push subscriptions for this user
  delete from public.push_subscriptions where user_id = caller_uid;

  -- Delete from auth.users (cascades to public.profiles)
  delete from auth.users where id = caller_uid;
end;
$$;

-- ── Audit Log Triggers ────────────────────────────────────────────────────────
-- Record audit rows atomically from mutations inside the database.
-- Uses auth.uid() directly to prevent client forgery of profile_id/user_id.

create or replace function public.audit_expenses()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_actor uuid := auth.uid();
  v_mess_id uuid;
  v_cycle_id uuid;
  v_action text;
  v_title text;
  v_changes jsonb := '[]'::jsonb;
begin
  if v_actor is null then
    v_actor := coalesce(NEW.user_id, OLD.user_id);
  end if;

  v_mess_id := coalesce(NEW.mess_id, OLD.mess_id);
  v_cycle_id := coalesce(NEW.cycle_id, OLD.cycle_id);

  if TG_OP = 'INSERT' then
    if NEW.deleted_at is not null then return NEW; end if;
    v_action := 'create';
    v_title := 'Added ' || NEW.type || ' expense';
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'description', 'label', 'Description', 'value', NEW.description),
      jsonb_build_object('field', 'amount', 'label', 'Amount', 'value', NEW.amount),
      jsonb_build_object('field', 'type', 'label', 'Type', 'value', NEW.type),
      jsonb_build_object('field', 'shopped_by', 'label', 'Shopped By', 'value', NEW.shopped_by),
      jsonb_build_object('field', 'date', 'label', 'Date', 'value', NEW.date::text)
    );
  elsif TG_OP = 'UPDATE' then
    if OLD.deleted_at is null and NEW.deleted_at is not null then
      v_action := 'delete';
      v_title := 'Deleted ' || OLD.type || ' expense';
      v_changes := jsonb_build_array(
        jsonb_build_object('field', 'description', 'label', 'Description', 'value', OLD.description),
        jsonb_build_object('field', 'amount', 'label', 'Amount', 'value', OLD.amount),
        jsonb_build_object('field', 'type', 'label', 'Type', 'value', OLD.type),
        jsonb_build_object('field', 'shopped_by', 'label', 'Shopped By', 'value', OLD.shopped_by),
        jsonb_build_object('field', 'date', 'label', 'Date', 'value', OLD.date::text)
      );
    elsif OLD.deleted_at is not null and NEW.deleted_at is null then
      v_action := 'create';
      v_title := 'Restored ' || NEW.type || ' expense';
      v_changes := jsonb_build_array(
        jsonb_build_object('field', 'description', 'label', 'Description', 'value', NEW.description),
        jsonb_build_object('field', 'amount', 'label', 'Amount', 'value', NEW.amount),
        jsonb_build_object('field', 'type', 'label', 'Type', 'value', NEW.type),
        jsonb_build_object('field', 'shopped_by', 'label', 'Shopped By', 'value', NEW.shopped_by),
        jsonb_build_object('field', 'date', 'label', 'Date', 'value', NEW.date::text)
      );
    else
      if OLD.description <> NEW.description then
        v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'description', 'label', 'Description', 'from', OLD.description, 'to', NEW.description));
      end if;
      if OLD.amount <> NEW.amount then
        v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'amount', 'label', 'Amount', 'from', OLD.amount, 'to', NEW.amount));
      end if;
      if OLD.type <> NEW.type then
        v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'type', 'label', 'Type', 'from', OLD.type, 'to', NEW.type));
      end if;
      if OLD.shopped_by <> NEW.shopped_by then
        v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'shopped_by', 'label', 'Shopped By', 'from', OLD.shopped_by, 'to', NEW.shopped_by));
      end if;
      if OLD.date <> NEW.date then
        v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'date', 'label', 'Date', 'from', OLD.date::text, 'to', NEW.date::text));
      end if;

      if jsonb_array_length(v_changes) = 0 then
        return NEW;
      end if;

      v_action := 'update';
      v_title := 'Updated ' || NEW.type || ' expense';
    end if;
  elsif TG_OP = 'DELETE' then
    v_action := 'delete';
    v_title := 'Deleted ' || OLD.type || ' expense';
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'description', 'label', 'Description', 'value', OLD.description),
      jsonb_build_object('field', 'amount', 'label', 'Amount', 'value', OLD.amount),
      jsonb_build_object('field', 'type', 'label', 'Type', 'value', OLD.type),
      jsonb_build_object('field', 'shopped_by', 'label', 'Shopped By', 'value', OLD.shopped_by),
      jsonb_build_object('field', 'date', 'label', 'Date', 'value', OLD.date::text)
    );
  end if;

  if v_mess_id is not null and v_cycle_id is not null then
    insert into public.changelog_entries (
      user_id, profile_id, mess_id, cycle_id, entity_type, entity_id, action, title, changes, created_at
    ) values (
      v_actor, v_actor, v_mess_id, v_cycle_id, 'expense', coalesce(NEW.id, OLD.id), v_action, v_title, v_changes, now()
    );
  end if;

  return coalesce(NEW, OLD);
end;
$$;

create or replace function public.validate_expense_shopper_member()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.shopped_by_member_id is not null and not exists (
    select 1 from public.members m
    where m.id = new.shopped_by_member_id and m.mess_id = new.mess_id
  ) then
    raise exception 'Payer must be a member of the same mess';
  end if;
  return new;
end;
$$;

create or replace function public.audit_cycle_deposits()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_actor uuid := auth.uid();
  v_mess_id uuid;
  v_cycle_id uuid;
  v_member_name text;
  v_prev_balance numeric;
  v_action text;
  v_title text;
  v_changes jsonb := '[]'::jsonb;
begin
  if v_actor is null then
    v_actor := coalesce(NEW.user_id, OLD.user_id);
  end if;

  v_mess_id := coalesce(NEW.mess_id, OLD.mess_id);
  v_cycle_id := coalesce(NEW.cycle_id, OLD.cycle_id);

  select name into v_member_name
  from public.members
  where id = coalesce(NEW.member_id, OLD.member_id);

  if TG_OP = 'INSERT' then
    select coalesce(sum(amount), 0) into v_prev_balance
    from public.cycle_deposits
    where cycle_id = NEW.cycle_id and member_id = NEW.member_id and id <> NEW.id;

    v_action := 'create';
    v_title := 'Added deposit for ' || coalesce(v_member_name, 'member');
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'member', 'label', 'Member', 'value', coalesce(v_member_name, 'member')),
      jsonb_build_object('field', 'deposit_balance', 'label', 'Deposit Balance', 'from', v_prev_balance, 'to', v_prev_balance + NEW.amount),
      jsonb_build_object('field', 'transaction_amount', 'label', 'Transaction', 'value', NEW.amount),
      jsonb_build_object('field', 'kind', 'label', 'Kind', 'value', NEW.kind)
    );
    if NEW.note is not null and trim(NEW.note) <> '' then
      v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'note', 'label', 'Note', 'value', NEW.note));
    end if;
  elsif TG_OP = 'UPDATE' then
    if OLD.amount = NEW.amount and OLD.note is not distinct from NEW.note and OLD.kind is not distinct from NEW.kind then
      return NEW;
    end if;

    select coalesce(sum(amount), 0) into v_prev_balance
    from public.cycle_deposits
    where cycle_id = NEW.cycle_id and member_id = NEW.member_id and id <> NEW.id;

    v_action := 'update';
    v_title := 'Updated deposit for ' || coalesce(v_member_name, 'member');
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'member', 'label', 'Member', 'value', coalesce(v_member_name, 'member')),
      jsonb_build_object('field', 'deposit_balance', 'label', 'Deposit Balance', 'from', v_prev_balance + OLD.amount, 'to', v_prev_balance + NEW.amount),
      jsonb_build_object('field', 'transaction_amount', 'label', 'Transaction', 'value', NEW.amount)
    );
    if OLD.kind is distinct from NEW.kind then
      v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'kind', 'label', 'Kind', 'from', OLD.kind, 'to', NEW.kind));
    end if;
    if NEW.note is not null and trim(NEW.note) <> '' then
      v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'note', 'label', 'Note', 'value', NEW.note));
    end if;
  elsif TG_OP = 'DELETE' then
    select coalesce(sum(amount), 0) into v_prev_balance
    from public.cycle_deposits
    where cycle_id = OLD.cycle_id and member_id = OLD.member_id and id <> OLD.id;

    v_action := 'delete';
    v_title := 'Removed deposit for ' || coalesce(v_member_name, 'member');
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'member', 'label', 'Member', 'value', coalesce(v_member_name, 'member')),
      jsonb_build_object('field', 'deposit_balance', 'label', 'Deposit Balance', 'from', v_prev_balance + OLD.amount, 'to', v_prev_balance),
      jsonb_build_object('field', 'transaction_amount', 'label', 'Transaction', 'value', OLD.amount),
      jsonb_build_object('field', 'kind', 'label', 'Kind', 'value', OLD.kind)
    );
    if OLD.note is not null and trim(OLD.note) <> '' then
      v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'note', 'label', 'Note', 'value', OLD.note));
    end if;
  end if;

  if v_mess_id is not null and v_cycle_id is not null then
    insert into public.changelog_entries (
      user_id, profile_id, mess_id, cycle_id, entity_type, entity_id, action, title, changes, created_at
    ) values (
      v_actor, v_actor, v_mess_id, v_cycle_id, 'deposit', coalesce(NEW.id, OLD.id), v_action, v_title, v_changes, now()
    );
  end if;

  return coalesce(NEW, OLD);
end;
$$;

create or replace function public.audit_meal_logs()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_actor uuid := auth.uid();
  v_mess_id uuid;
  v_cycle_id uuid;
  v_member_name text;
  v_action text;
  v_title text;
  v_changes jsonb;
  v_batch_key text;
begin
  if v_actor is null then
    v_actor := coalesce(NEW.profile_id, NEW.user_id, OLD.profile_id, OLD.user_id);
  end if;

  v_mess_id := coalesce(NEW.mess_id, OLD.mess_id);
  v_cycle_id := coalesce(NEW.cycle_id, OLD.cycle_id);

  select name into v_member_name
  from public.members
  where id = coalesce(NEW.member_id, OLD.member_id);

  if TG_OP = 'INSERT' then
    if NEW.count = 0 then return NEW; end if;
    v_action := 'create';
    v_title := 'Updated meal logs';
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'date', 'label', 'Date', 'value', NEW.date::text),
      jsonb_build_object('field', 'member:' || NEW.member_id::text, 'label', coalesce(v_member_name, 'Member'), 'from', 0, 'to', NEW.count)
    );
  elsif TG_OP = 'UPDATE' then
    if OLD.count = NEW.count then return NEW; end if;
    v_action := case when NEW.count = 0 then 'delete' when OLD.count = 0 then 'create' else 'update' end;
    v_title := 'Updated meal logs';
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'date', 'label', 'Date', 'value', NEW.date::text),
      jsonb_build_object('field', 'member:' || NEW.member_id::text, 'label', coalesce(v_member_name, 'Member'), 'from', OLD.count, 'to', NEW.count)
    );
  elsif TG_OP = 'DELETE' then
    if OLD.count = 0 then return OLD; end if;
    v_action := 'delete';
    v_title := 'Updated meal logs';
    v_changes := jsonb_build_array(
      jsonb_build_object('field', 'date', 'label', 'Date', 'value', OLD.date::text),
      jsonb_build_object('field', 'member:' || OLD.member_id::text, 'label', coalesce(v_member_name, 'Member'), 'from', OLD.count, 'to', 0)
    );
  end if;

  if v_mess_id is not null and v_cycle_id is not null then
    v_batch_key := format('meal_log:%s:%s:%s', txid_current(), v_cycle_id, coalesce(NEW.date, OLD.date));
    insert into public.changelog_entries as current_entry (
      user_id, profile_id, mess_id, cycle_id, entity_type, entity_id, action, title, changes, created_at, batch_key
    ) values (
      v_actor, v_actor, v_mess_id, v_cycle_id, 'meal_log', coalesce(NEW.id, OLD.id), v_action, v_title, v_changes, now(), v_batch_key
    )
    on conflict (batch_key) where batch_key is not null do update
    set action = case
          when current_entry.action = excluded.action then current_entry.action
          else 'update'
        end,
        title = 'Updated meal logs',
        changes = current_entry.changes || (
          select coalesce(jsonb_agg(item.change), '[]'::jsonb)
          from jsonb_array_elements(excluded.changes) as item(change)
          where item.change ->> 'field' <> 'date'
        );
  end if;

  return coalesce(NEW, OLD);
end;
$$;

create or replace function public.audit_members()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_actor uuid := auth.uid();
  v_mess_id uuid;
  v_cycle_id uuid;
  v_action text;
  v_title text;
  v_changes jsonb := '[]'::jsonb;
begin
  if v_actor is null then
    v_actor := coalesce(NEW.profile_id, NEW.user_id, OLD.profile_id, OLD.user_id);
  end if;

  v_mess_id := coalesce(NEW.mess_id, OLD.mess_id);

  select id into v_cycle_id
  from public.cycles
  where mess_id = v_mess_id and status = 'active'
  order by started_at desc limit 1;

  if v_cycle_id is null then
    select id into v_cycle_id
    from public.cycles
    where mess_id = v_mess_id
    order by started_at desc limit 1;
  end if;

  if TG_OP = 'INSERT' then
    if NEW.deleted_at is not null then return NEW; end if;
    v_action := 'create';
    v_title := 'Added member ' || NEW.name;
    v_changes := jsonb_build_array(jsonb_build_object('field', 'name', 'label', 'Name', 'value', NEW.name));
  elsif TG_OP = 'UPDATE' then
    if OLD.deleted_at is null and NEW.deleted_at is not null then
      v_action := 'delete';
      v_title := 'Archived member ' || OLD.name;
      v_changes := jsonb_build_array(jsonb_build_object('field', 'name', 'label', 'Name', 'value', OLD.name));
    elsif OLD.deleted_at is not null and NEW.deleted_at is null then
      v_action := 'create';
      v_title := 'Restored member ' || NEW.name;
      v_changes := jsonb_build_array(jsonb_build_object('field', 'name', 'label', 'Name', 'value', NEW.name));
    else
      if OLD.name <> NEW.name then
        v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'name', 'label', 'Name', 'from', OLD.name, 'to', NEW.name));
      end if;
      if OLD.avatar is distinct from NEW.avatar then
        v_changes := v_changes || jsonb_build_array(jsonb_build_object('field', 'avatar', 'label', 'Avatar', 'from', OLD.avatar, 'to', NEW.avatar));
      end if;

      if jsonb_array_length(v_changes) = 0 then
        return NEW;
      end if;

      v_action := 'update';
      v_title := 'Updated member ' || NEW.name;
    end if;
  elsif TG_OP = 'DELETE' then
    v_action := 'delete';
    v_title := 'Deleted member ' || OLD.name;
    v_changes := jsonb_build_array(jsonb_build_object('field', 'name', 'label', 'Name', 'value', OLD.name));
  end if;

  if v_mess_id is not null then
    insert into public.changelog_entries (
      user_id, profile_id, mess_id, cycle_id, entity_type, entity_id, action, title, changes, created_at
    ) values (
      v_actor, v_actor, v_mess_id, v_cycle_id, 'member', coalesce(NEW.id, OLD.id), v_action, v_title, v_changes, now()
    );
  end if;

  return coalesce(NEW, OLD);
end;
$$;

revoke all on function public.create_mess(text), public.set_mess_role(uuid, text), public.update_mess_settings(text), public.delete_current_mess(), public.update_user_profile(text, text) from public;
grant execute on function public.create_mess(text), public.set_mess_role(uuid, text), public.update_mess_settings(text), public.delete_current_mess(), public.update_user_profile(text, text) to authenticated;
revoke all on function public.link_member_profile(uuid, uuid), public.create_member_invite(uuid), public.list_member_invites(), public.revoke_member_invite(uuid), public.accept_member_invite(uuid) from public;
grant execute on function public.link_member_profile(uuid, uuid), public.create_member_invite(uuid), public.list_member_invites(), public.revoke_member_invite(uuid), public.accept_member_invite(uuid) to authenticated;
revoke all on function public.get_member_invite_preview(text) from public;
grant execute on function public.get_member_invite_preview(text) to anon, authenticated;
revoke all on function public.start_new_cycle(text, timestamptz, uuid, jsonb), public.post_notice(text, timestamptz, text), public.mark_cycle_closed(uuid) from public;
grant execute on function public.start_new_cycle(text, timestamptz, uuid, jsonb), public.post_notice(text, timestamptz, text), public.mark_cycle_closed(uuid) to authenticated;
revoke all on function public.reorder_mess_members(uuid[]) from public;
grant execute on function public.reorder_mess_members(uuid[]) to authenticated;
revoke all on function public.remove_mess_member(uuid), public.restore_mess_member(uuid), public.leave_mess(), public.transfer_manager(uuid), public.delete_user_account() from public;
grant execute on function public.remove_mess_member(uuid), public.restore_mess_member(uuid), public.leave_mess(), public.transfer_manager(uuid), public.delete_user_account() to authenticated;

-- Freeze balances for pending cycles created before settlement snapshots existed.
with eligible_cycles as (
  select c.id, c.members_snapshot
  from public.cycles c
  where c.status in ('pending', 'closed')
    and c.settlement_snapshot is null
    and jsonb_typeof(c.members_snapshot) = 'array'
), roster as (
  select c.id as cycle_id, (entry.value ->> 'id')::uuid as member_id, entry.ordinality
  from eligible_cycles c
  cross join lateral jsonb_array_elements(c.members_snapshot) with ordinality as entry(value, ordinality)
  where jsonb_typeof(entry.value -> 'id') = 'string'
), totals as (
  select c.id as cycle_id,
    (select coalesce(sum(d.amount), 0) from public.cycle_deposits d join roster r on r.cycle_id = c.id and r.member_id = d.member_id where d.cycle_id = c.id) as deposits,
    (select coalesce(sum(e.amount), 0) from public.expenses e where e.cycle_id = c.id and e.deleted_at is null and e.type = 'meal') as meal_expenses,
    (select coalesce(sum(e.amount), 0) from public.expenses e where e.cycle_id = c.id and e.deleted_at is null and e.type = 'utility') as utility_expenses,
    (select coalesce(sum(l.count), 0) from public.meal_logs l join roster r on r.cycle_id = c.id and r.member_id = l.member_id where l.cycle_id = c.id) as meals,
    (select count(*) from roster r where r.cycle_id = c.id) as member_count
  from eligible_cycles c
), member_inputs as (
  select r.cycle_id, r.member_id, r.ordinality,
    t.deposits, t.meal_expenses, t.utility_expenses, t.meals, t.member_count,
    coalesce((select sum(d.amount) from public.cycle_deposits d where d.cycle_id = r.cycle_id and d.member_id = r.member_id), 0) as deposited,
    coalesce((select sum(l.count) from public.meal_logs l where l.cycle_id = r.cycle_id and l.member_id = r.member_id), 0) as meals_eaten
  from roster r
  join totals t on t.cycle_id = r.cycle_id
), raw_balances as (
  select *,
    deposited
      - case when meals > 0 then meals_eaten * meal_expenses / meals else 0 end
      - case when member_count > 0 then utility_expenses / member_count else 0 end as raw_balance
  from member_inputs
), cleaned as (
  select *,
    case
      when abs(floor((raw_balance + 0.000000000000001) * 10000 + 0.5) / 10000) < 0.000001 then 0::numeric
      else floor((raw_balance + 0.000000000000001) * 10000 + 0.5) / 10000
    end as balance
  from raw_balances
), floored as (
  select *, floor(balance) as base_balance, balance - floor(balance) as remainder
  from cleaned
), ranked as (
  select *,
    row_number() over (partition by cycle_id order by remainder desc, member_id) as remainder_rank,
    sum(base_balance) over (partition by cycle_id) as sum_floor,
    count(*) over (partition by cycle_id) as allocation_count,
    floor((deposits - meal_expenses - utility_expenses) + 0.5) as target_balance
  from floored
), allocated as (
  select *,
    base_balance + case
      when remainder_rank <= greatest(0, least(allocation_count, target_balance - sum_floor)) then 1
      else 0
    end as final_balance
  from ranked
), snapshots as (
  select cycle_id,
    jsonb_agg(jsonb_build_object(
      'memberId', member_id,
      'balance', final_balance,
      'deposited', deposited
    ) order by ordinality) as settlement_snapshot
  from allocated
  group by cycle_id
)
update public.cycles c
set settlement_snapshot = s.settlement_snapshot
from snapshots s
where c.id = s.cycle_id and c.settlement_snapshot is null;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.search_changelog_entries(
  cycle_ids_input uuid[],
  entity_type_input text,
  action_input text,
  search_input text,
  offset_input integer,
  limit_input integer
)
returns table (
  id uuid,
  cycle_id uuid,
  user_id uuid,
  profile_id uuid,
  entity_type text,
  entity_id uuid,
  action text,
  title text,
  changes jsonb,
  created_at timestamptz,
  actor_profile_id uuid,
  actor_full_name text,
  actor_picture_url text,
  actor_role text
)
language sql stable security invoker set search_path = public
as $$
  select entry.id,
    entry.cycle_id,
    entry.user_id,
    entry.profile_id,
    entry.entity_type,
    entry.entity_id,
    entry.action,
    entry.title,
    entry.changes,
    entry.created_at,
    actor.id as actor_profile_id,
    actor.full_name as actor_full_name,
    actor.picture_url as actor_picture_url,
    actor.role::text as actor_role
  from public.changelog_entries entry
  left join public.profiles actor on actor.id = coalesce(entry.profile_id, entry.user_id)
  where entry.mess_id = (select public.current_mess_id())
    and entry.cycle_id = any(cycle_ids_input)
    and (entity_type_input = 'all' or entry.entity_type = entity_type_input)
    and (
      action_input = 'all'
      or entry.action = action_input
    )
    and (
      nullif(trim(search_input), '') is null
      or position(
        lower(trim(search_input)) in lower(concat_ws(' ', entry.title, entry.changes::text, actor.full_name))
      ) > 0
    )
  order by entry.created_at desc
  offset greatest(coalesce(offset_input, 0), 0)
  limit least(greatest(coalesce(limit_input, 50), 1), 100);
$$;

revoke all on function public.search_changelog_entries(uuid[], text, text, text, integer, integer) from public;
grant execute on function public.search_changelog_entries(uuid[], text, text, text, integer, integer) to authenticated;

create or replace function public.save_meal_logs(
  cycle_id_input uuid,
  date_input date,
  entries_input jsonb,
  expected_input jsonb
)
returns setof public.meal_logs
language plpgsql security invoker set search_path = public
as $$
declare
  v_entry jsonb;
  v_expected jsonb;
  v_current public.meal_logs%rowtype;
  v_member_id uuid;
  v_count numeric;
  v_expected_count numeric;
  v_expected_updated_at timestamptz;
  v_expected_exists boolean;
  v_current_exists boolean;
  v_mess_id uuid := public.current_mess_id();
begin
  if auth.uid() is null or v_mess_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;
  if cycle_id_input is null or date_input is null or entries_input is null or expected_input is null
    or jsonb_typeof(entries_input) <> 'array'
    or jsonb_typeof(expected_input) <> 'array' then
    raise exception using errcode = '22023', message = 'Invalid meal log save payload';
  end if;

  if not exists (
    select 1 from public.cycles
    where id = cycle_id_input and mess_id = v_mess_id
  ) then
    raise exception using errcode = '42501', message = 'Cycle is not in the current mess';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(entries_input) as item(value)
    where nullif(value ->> 'memberId', '') is null
      or nullif(value ->> 'count', '') is null
      or (value ->> 'count')::numeric < 0
  ) or (
    select count(*) <> count(distinct value ->> 'memberId')
    from jsonb_array_elements(entries_input) as item(value)
  ) then
    raise exception using errcode = '22023', message = 'Invalid or duplicate meal log entries';
  end if;

  for v_entry in
    select value from jsonb_array_elements(entries_input) as item(value)
    order by value ->> 'memberId'
  loop
    v_member_id := (v_entry ->> 'memberId')::uuid;
    v_count := (v_entry ->> 'count')::numeric;

    if not exists (
      select 1 from public.members
      where id = v_member_id and mess_id = v_mess_id
    ) then
      raise exception using errcode = '42501', message = 'Member is not in the current mess';
    end if;

    select value into v_expected
    from jsonb_array_elements(expected_input) as item(value)
    where value ->> 'memberId' = v_member_id::text;
    if not found then
      raise exception using errcode = '22023', message = 'Missing expected meal log version';
    end if;
    v_expected_exists := coalesce((v_expected ->> 'exists')::boolean, false);
    v_expected_count := coalesce((v_expected ->> 'count')::numeric, 0);
    v_expected_updated_at := nullif(v_expected ->> 'updatedAt', '')::timestamptz;

    select * into v_current
    from public.meal_logs
    where cycle_id = cycle_id_input
      and date = date_input
      and member_id = v_member_id
    for update;
    v_current_exists := found;

    if v_expected_exists <> v_current_exists
      or (v_expected_exists and (
        v_current.count <> v_expected_count
        or (v_expected_updated_at is not null and v_current.updated_at <> v_expected_updated_at)
      )) then
      raise exception using errcode = 'P0001', message = 'MEAL_LOG_CONFLICT: This meal log changed on another device. Reload it before saving again.';
    end if;

    if v_current_exists then
      if v_current.count <> v_count then
        update public.meal_logs set count = v_count where id = v_current.id;
      end if;
    elsif v_count > 0 then
      insert into public.meal_logs (member_id, cycle_id, date, count, mess_id, user_id)
      values (v_member_id, cycle_id_input, date_input, v_count, v_mess_id, auth.uid());
    end if;
  end loop;

  return query
  select ml.* from public.meal_logs ml
  where ml.cycle_id = cycle_id_input
    and ml.date = date_input
    and ml.member_id in (
      select (value ->> 'memberId')::uuid
      from jsonb_array_elements(entries_input) as item(value)
    )
  order by ml.member_id;
end;
$$;

revoke all on function public.save_meal_logs(uuid, date, jsonb, jsonb) from public;
grant execute on function public.save_meal_logs(uuid, date, jsonb, jsonb) to authenticated;

-- Atomically claim due meal reminders and return their push subscriptions.
-- This keeps candidate filtering, today's-log checks, and deduplication inside
-- Postgres so the server never sends large .in(...) queries through PostgREST.
create or replace function public.claim_meal_log_reminders(timezone_input text)
returns table (
  id uuid,
  user_id uuid,
  profile_id uuid,
  mess_id uuid,
  cycle_id uuid,
  dedupe_key text,
  endpoint text,
  p256dh text,
  auth text
)
language sql
security definer
set search_path = public
as $$
  with candidate_cycles as (
    select c.id, c.mess_id, c.user_id,
           (statement_timestamp() at time zone coalesce(m.timezone, timezone_input))::date as local_date,
           (statement_timestamp() at time zone coalesce(m.timezone, timezone_input))::time as local_time
    from public.cycles c
    left join public.messes m on m.id = c.mess_id
    where c.status = 'active'
      and c.deleted_at is null
  ),
  eligible as (
    select distinct
      p.id as user_id,
      p.id as profile_id,
      c.mess_id,
      c.id as cycle_id,
      to_char(c.local_date, 'YYYY-MM-DD') || ':' || c.id::text as dedupe_key
    from candidate_cycles c
    join public.profiles p
      on (c.mess_id is not null and p.mess_id = c.mess_id)
      or (c.mess_id is null and p.id = c.user_id)
    where p.role in ('manager', 'coordinator')
      and p.reminder_time <= c.local_time
      and p.notification_preferences->>'global' is distinct from 'false'
      and exists (
        select 1 from public.push_subscriptions s
        where s.user_id = p.id and s.audience = 'main'
      )
      and not exists (
        select 1 from public.meal_logs ml
        where ml.mess_id is not distinct from c.mess_id
          and ml.cycle_id = c.id
          and ml.date = c.local_date
      )
      and not exists (
        select 1 from public.notification_deliveries d
        where d.user_id = p.id
          and d.type = 'meal_log_reminder'
          and d.dedupe_key = to_char(c.local_date, 'YYYY-MM-DD') || ':' || c.id::text
      )
  ),
  claimed as (
    insert into public.notification_deliveries (user_id, type, dedupe_key, mess_id, profile_id)
    select e.user_id, 'meal_log_reminder', e.dedupe_key, e.mess_id, e.profile_id
    from eligible e
    on conflict (user_id, type, dedupe_key) do nothing
    returning notification_deliveries.user_id, notification_deliveries.dedupe_key
  )
  select s.id, e.user_id, e.profile_id, e.mess_id, e.cycle_id, e.dedupe_key,
         s.endpoint, s.p256dh, s.auth
  from claimed c
  join eligible e on e.user_id = c.user_id and e.dedupe_key = c.dedupe_key
  join public.push_subscriptions s on s.user_id = e.user_id and s.audience = 'main';
$$;

revoke all on function public.claim_meal_log_reminders(text) from public, anon, authenticated;
grant execute on function public.claim_meal_log_reminders(text) to service_role;

-- Remove category preferences now that notification delivery uses one master toggle.
update public.profiles
set notification_preferences = notification_preferences - 'categories'
where notification_preferences ? 'categories';

-- Fetch rows for a requested cycle set, or perform a recovery sync when the
-- cycle array is NULL. Recovery returns roster/cycle/notice/meal-off metadata
-- plus only financial rows newer than the supplied watermark. The short client
-- overlap handles transactions that commit around the previous sync boundary.
drop function if exists public.fetch_cycle_rows_for_scope(uuid, uuid[]);
drop function if exists public.fetch_cycle_rows_for_scope(uuid, uuid[], timestamptz);
create or replace function public.fetch_cycle_rows_for_scope(
  mess_id_input uuid,
  cycle_ids_input uuid[],
  changed_after_input timestamptz default null,
  previous_cycle_ids_input uuid[] default '{}'::uuid[]
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with target_cycles as (
    select c.id
    from public.cycles c
    where c.mess_id = mess_id_input
      and c.deleted_at is null
      and (
        (cycle_ids_input is null and (
          c.status in ('active', 'pending')
          or c.id = any(coalesce(previous_cycle_ids_input, '{}'::uuid[]))
        ))
        or (cycle_ids_input is not null and c.id = any(cycle_ids_input))
      )
  )
  select jsonb_build_object(
    'deposits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'cycle_id', d.cycle_id, 'member_id', d.member_id,
        'amount', d.amount, 'kind', d.kind, 'note', d.note, 'created_at', d.created_at
      ) order by d.created_at asc, d.id asc)
      from public.cycle_deposits d
      where d.mess_id = mess_id_input
        and d.cycle_id in (select id from target_cycles)
        and (changed_after_input is null or d.created_at > changed_after_input)
    ), '[]'::jsonb),
    'expenses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'cycle_id', e.cycle_id, 'amount', e.amount,
        'description', e.description, 'type', e.type, 'date', e.date,
        'shopped_by', e.shopped_by, 'shopped_by_member_id', e.shopped_by_member_id, 'updated_at', e.updated_at
      ) order by e.date desc, e.id asc)
      from public.expenses e
      where e.mess_id = mess_id_input
        and e.cycle_id in (select id from target_cycles)
        and e.deleted_at is null
        and (changed_after_input is null or e.updated_at > changed_after_input)
    ), '[]'::jsonb),
    'deleted_expense_ids', coalesce((
      select jsonb_agg(e.id)
      from public.expenses e
      where changed_after_input is not null
        and e.mess_id = mess_id_input
        and e.cycle_id in (select id from target_cycles)
        and e.deleted_at is not null
        and e.updated_at > changed_after_input
    ), '[]'::jsonb),
    'meal_logs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ml.id, 'cycle_id', ml.cycle_id, 'member_id', ml.member_id,
        'date', ml.date, 'count', ml.count, 'updated_at', ml.updated_at
      ) order by ml.date desc, ml.id asc)
      from public.meal_logs ml
      where ml.mess_id = mess_id_input
        and ml.cycle_id in (select id from target_cycles)
        and (changed_after_input is null or ml.updated_at > changed_after_input)
    ), '[]'::jsonb),
    'members', case when cycle_ids_input is null then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.name, 'avatar', m.avatar,
        'created_at', m.created_at, 'joined_at', m.joined_at, 'deleted_at', m.deleted_at,
        'delete_expires_at', m.delete_expires_at, 'profile_id', m.profile_id
      ) order by m.sort_order asc nulls last, m.created_at asc)
      from public.members m where m.mess_id = mess_id_input
    ), '[]'::jsonb) else '[]'::jsonb end,
    'cycles', case when cycle_ids_input is null then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'status', c.status,
        'started_at', c.started_at, 'closed_at', c.closed_at,
        'finalized_at', c.finalized_at, 'members_snapshot', c.members_snapshot,
        'utility_split_policy', c.utility_split_policy,
        'settlement_snapshot', c.settlement_snapshot
      ) order by c.started_at desc)
      from public.cycles c
      where c.mess_id = mess_id_input and c.deleted_at is null
    ), '[]'::jsonb) else '[]'::jsonb end,
    'notice', case when cycle_ids_input is null then (
      select jsonb_build_object(
        'id', n.id, 'title', n.title, 'content', n.content,
        'expires_at', n.expires_at, 'created_at', n.created_at
      ) from public.notices n
      where n.mess_id = mess_id_input and n.expires_at > now()
      order by n.created_at desc limit 1
    ) else null end,
    'meal_off_requests', case when cycle_ids_input is null then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'mess_id', r.mess_id, 'cycle_id', r.cycle_id,
        'member_id', r.member_id, 'requested_by_profile_id', r.requested_by_profile_id,
        'start_date', r.start_date, 'end_date', r.end_date,
        'meal_period', r.meal_period, 'status', r.status,
        'note', r.note, 'created_at', r.created_at
      ) order by r.start_date asc, r.created_at desc)
      from public.meal_off_requests r
      where r.mess_id = mess_id_input and r.status in ('pending', 'approved')
    ), '[]'::jsonb) else '[]'::jsonb end,
    'sync_time', now()
  );
$$;

revoke all on function public.fetch_cycle_rows_for_scope(uuid, uuid[], timestamptz, uuid[]) from public, anon;
grant execute on function public.fetch_cycle_rows_for_scope(uuid, uuid[], timestamptz, uuid[]) to authenticated, service_role;

-- Initial app payload: one authenticated request for the mess roster, cycle
-- summaries, active/pending cycle rows, current notice, and meal-off requests.
-- Keep this SECURITY INVOKER so all existing tenant RLS policies still apply.
create or replace function public.get_mess_bootstrap()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with scope as (
    select public.current_mess_id() as mess_id
  ),
  visible_cycles as (
    select c.id, c.name, c.status, c.started_at, c.closed_at, c.finalized_at,
           c.members_snapshot, c.settlement_snapshot, c.utility_split_policy
    from public.cycles c
    where c.mess_id = (select mess_id from scope)
      and c.deleted_at is null
  )
  select jsonb_build_object(
    'mess_settings', (
      select jsonb_build_object('timezone', m.timezone, 'utility_split_policy', m.utility_split_policy)
      from public.messes m where m.id = (select mess_id from scope)
    ),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.name, 'avatar', m.avatar,
        'created_at', m.created_at, 'joined_at', m.joined_at, 'deleted_at', m.deleted_at,
        'delete_expires_at', m.delete_expires_at, 'profile_id', m.profile_id
      ) order by m.sort_order asc nulls last, m.created_at asc)
      from public.members m
      where m.mess_id = (select mess_id from scope)
    ), '[]'::jsonb),
    'cycles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'status', c.status,
        'started_at', c.started_at, 'closed_at', c.closed_at,
        'finalized_at', c.finalized_at,
        'members_snapshot', c.members_snapshot,
        'utility_split_policy', c.utility_split_policy,
        'settlement_snapshot', c.settlement_snapshot
      ) order by c.started_at desc)
      from visible_cycles c
    ), '[]'::jsonb),
    'deposits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'cycle_id', d.cycle_id, 'member_id', d.member_id,
        'amount', d.amount, 'kind', d.kind, 'note', d.note, 'created_at', d.created_at
      ) order by d.created_at asc, d.id asc)
      from public.cycle_deposits d
      where d.mess_id = (select mess_id from scope)
        and d.cycle_id in (select id from visible_cycles where status in ('active', 'pending'))
    ), '[]'::jsonb),
    'expenses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'cycle_id', e.cycle_id, 'amount', e.amount,
        'description', e.description, 'type', e.type, 'date', e.date,
        'shopped_by', e.shopped_by, 'shopped_by_member_id', e.shopped_by_member_id, 'updated_at', e.updated_at
      ) order by e.date desc, e.id asc)
      from public.expenses e
      where e.mess_id = (select mess_id from scope)
        and e.cycle_id in (select id from visible_cycles where status in ('active', 'pending'))
        and e.deleted_at is null
    ), '[]'::jsonb),
    'meal_logs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ml.id, 'cycle_id', ml.cycle_id, 'member_id', ml.member_id,
        'date', ml.date, 'count', ml.count, 'updated_at', ml.updated_at
      ) order by ml.date desc, ml.id asc)
      from public.meal_logs ml
      where ml.mess_id = (select mess_id from scope)
        and ml.cycle_id in (select id from visible_cycles where status in ('active', 'pending'))
    ), '[]'::jsonb),
    'notice', (
      select jsonb_build_object(
        'id', n.id, 'title', n.title, 'content', n.content,
        'expires_at', n.expires_at, 'created_at', n.created_at
      )
      from public.notices n
      where n.mess_id = (select mess_id from scope)
        and n.expires_at > now()
      order by n.created_at desc
      limit 1
    ),
    'meal_off_requests', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'mess_id', r.mess_id, 'cycle_id', r.cycle_id,
        'member_id', r.member_id, 'requested_by_profile_id', r.requested_by_profile_id,
        'start_date', r.start_date, 'end_date', r.end_date,
        'meal_period', r.meal_period, 'status', r.status,
        'note', r.note, 'created_at', r.created_at
      ) order by r.start_date asc, r.created_at desc)
      from public.meal_off_requests r
      where r.mess_id = (select mess_id from scope)
        and r.status in ('pending', 'approved')
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.get_mess_bootstrap() from public, anon;
grant execute on function public.get_mess_bootstrap() to authenticated;

-- Export the full current mess dataset, including rows from closed cycles.
create or replace function public.get_mess_backup()
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  result jsonb;
begin
  if auth.uid() is null or current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can export a full mess backup';
  end if;

  select jsonb_build_object(
    'format', 'mealtrack-mess-backup',
    'version', 1,
    'exportedAt', now(),
    'messId', m.id,
    'mess', jsonb_build_object(
      'name', m.name,
      'timezone', m.timezone,
      'utilitySplitPolicy', m.utility_split_policy
    ),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', member.id, 'name', member.name, 'avatar', member.avatar,
        'profileId', member.profile_id, 'createdAt', member.created_at,
        'joinedAt', member.joined_at, 'deletedAt', member.deleted_at,
        'deleteExpiresAt', member.delete_expires_at, 'sortOrder', member.sort_order
      ) order by member.sort_order asc nulls last, member.created_at asc)
      from public.members member where member.mess_id = current_mess
    ), '[]'::jsonb),
    'cycles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'status', c.status,
        'startedAt', c.started_at, 'closedAt', c.closed_at,
        'finalizedAt', c.finalized_at, 'membersSnapshot', c.members_snapshot,
        'settlementSnapshot', c.settlement_snapshot,
        'utilitySplitPolicy', c.utility_split_policy
      ) order by c.started_at asc, c.id asc)
      from public.cycles c
      where c.mess_id = current_mess and c.deleted_at is null
    ), '[]'::jsonb),
    'expenses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'cycleId', e.cycle_id, 'amount', e.amount,
        'description', e.description, 'type', e.type, 'date', e.date,
        'shoppedBy', e.shopped_by, 'shoppedByMemberId', e.shopped_by_member_id,
        'createdAt', e.created_at, 'updatedAt', e.updated_at
      ) order by e.date asc, e.id asc)
      from public.expenses e
      where e.mess_id = current_mess and e.deleted_at is null
    ), '[]'::jsonb),
    'mealLogs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ml.id, 'cycleId', ml.cycle_id, 'memberId', ml.member_id,
        'date', ml.date, 'count', ml.count, 'createdAt', ml.created_at,
        'updatedAt', ml.updated_at
      ) order by ml.date asc, ml.id asc)
      from public.meal_logs ml where ml.mess_id = current_mess
    ), '[]'::jsonb),
    'deposits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'cycleId', d.cycle_id, 'memberId', d.member_id,
        'amount', d.amount, 'kind', d.kind, 'note', d.note,
        'createdAt', d.created_at
      ) order by d.created_at asc, d.id asc)
      from public.cycle_deposits d where d.mess_id = current_mess
    ), '[]'::jsonb)
  ) into result
  from public.messes m
  where m.id = current_mess;

  return result;
end;
$$;

revoke all on function public.get_mess_backup() from public, anon;
grant execute on function public.get_mess_backup() to authenticated;

-- Merge a backup atomically. Existing rows are never overwritten. All rows
-- are assigned to the caller's current mess, with actor IDs set to the caller.
create or replace function public.import_mess_backup(backup_input jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_mess uuid := public.current_mess_id();
  backup_members jsonb;
  backup_cycles jsonb;
  backup_expenses jsonb;
  backup_meal_logs jsonb;
  backup_deposits jsonb;
  imported_members integer := 0;
  imported_cycles integer := 0;
  imported_expenses integer := 0;
  imported_meal_logs integer := 0;
  imported_deposits integer := 0;
  active_count integer;
  backup_timezone text;
  backup_utility_policy text;
begin
  if auth.uid() is null or current_mess is null or not public.has_mess_role(array['manager']) then
    raise exception 'Only a mess manager can import a mess backup';
  end if;
  if coalesce(jsonb_typeof(backup_input), '') <> 'object'
     or coalesce(backup_input->>'format', 'mealtrack-mess-backup') <> 'mealtrack-mess-backup'
     or coalesce((backup_input->>'version')::integer, 1) <> 1 then
    raise exception 'This is not a supported MealTrack mess backup';
  end if;

  backup_members := coalesce(backup_input->'members', '[]'::jsonb)
    || coalesce(backup_input->'archivedMembers', '[]'::jsonb);
  backup_cycles := coalesce(backup_input->'cycles', '[]'::jsonb);
  backup_expenses := coalesce(backup_input->'expenses', '[]'::jsonb);
  backup_meal_logs := coalesce(backup_input->'mealLogs', '[]'::jsonb);
  backup_deposits := coalesce(backup_input->'deposits', '[]'::jsonb);

  if jsonb_typeof(backup_members) <> 'array'
     or jsonb_typeof(backup_cycles) <> 'array'
     or jsonb_typeof(backup_expenses) <> 'array'
     or jsonb_typeof(backup_meal_logs) <> 'array'
     or jsonb_typeof(backup_deposits) <> 'array' then
    raise exception 'The backup contains an invalid data section';
  end if;
  if jsonb_array_length(backup_members) + jsonb_array_length(backup_cycles)
     + jsonb_array_length(backup_expenses) + jsonb_array_length(backup_meal_logs)
     + jsonb_array_length(backup_deposits) > 200000 then
    raise exception 'The backup contains too many records to import at once';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(backup_members) as incoming(name text)
    where incoming.name is null or length(trim(incoming.name)) = 0
  ) then
    raise exception 'The backup contains a member without a name';
  end if;

  select count(*) into active_count
  from jsonb_array_elements(backup_cycles) as items(item)
  where item->>'status' = 'active';
  if active_count > 1 then
    raise exception 'The backup contains more than one active cycle';
  end if;
  if active_count = 1 and exists (
    select 1 from public.cycles existing
    where existing.mess_id = current_mess and existing.status = 'active' and existing.deleted_at is null
      and existing.id <> (select (item->>'id')::uuid from jsonb_array_elements(backup_cycles) as items(item) where item->>'status' = 'active' limit 1)
  ) then
    raise exception 'Close the current active cycle before importing a backup with a different active cycle';
  end if;

  -- Prevent globally unique UUIDs in a backup from silently referring to rows
  -- that belong to another mess.
  if exists (select 1 from jsonb_array_elements(backup_members) as items(item) join public.members existing_row on existing_row.id = (item->>'id')::uuid where existing_row.mess_id is distinct from current_mess)
     or exists (select 1 from jsonb_array_elements(backup_cycles) as items(item) join public.cycles existing_row on existing_row.id = (item->>'id')::uuid where existing_row.mess_id is distinct from current_mess)
     or exists (select 1 from jsonb_array_elements(backup_expenses) as items(item) join public.expenses existing_row on existing_row.id = (item->>'id')::uuid where existing_row.mess_id is distinct from current_mess)
     or exists (select 1 from jsonb_array_elements(backup_meal_logs) as items(item) join public.meal_logs existing_row on existing_row.id = (item->>'id')::uuid where existing_row.mess_id is distinct from current_mess)
     or exists (select 1 from jsonb_array_elements(backup_deposits) as items(item) join public.cycle_deposits existing_row on existing_row.id = (item->>'id')::uuid where existing_row.mess_id is distinct from current_mess) then
    raise exception 'The backup contains record IDs already used by another mess';
  end if;

  if exists (
    select 1 from jsonb_array_elements(backup_expenses) as items(item)
    where item->>'cycleId' is not null
      and not exists (select 1 from public.cycles c where c.id = (item->>'cycleId')::uuid and c.mess_id = current_mess)
      and not exists (select 1 from jsonb_array_elements(backup_cycles) as cycle_items(c) where c->>'id' = item->>'cycleId')
  ) or exists (
    select 1 from jsonb_array_elements(backup_meal_logs) as items(item)
    where item->>'cycleId' is not null
      and not exists (select 1 from public.cycles c where c.id = (item->>'cycleId')::uuid and c.mess_id = current_mess)
      and not exists (select 1 from jsonb_array_elements(backup_cycles) as cycle_items(c) where c->>'id' = item->>'cycleId')
  ) or exists (
    select 1 from jsonb_array_elements(backup_deposits) as items(item)
    where item->>'cycleId' is not null
      and not exists (select 1 from public.cycles c where c.id = (item->>'cycleId')::uuid and c.mess_id = current_mess)
      and not exists (select 1 from jsonb_array_elements(backup_cycles) as cycle_items(c) where c->>'id' = item->>'cycleId')
  ) then
    raise exception 'Every imported transaction must refer to a cycle in this backup or current mess';
  end if;
  if exists (
    select 1 from jsonb_array_elements(backup_meal_logs) as items(item)
    where not exists (select 1 from public.members m where m.id = (item->>'memberId')::uuid and m.mess_id = current_mess)
      and not exists (select 1 from jsonb_array_elements(backup_members) as member_items(m) where m->>'id' = item->>'memberId')
  ) or exists (
    select 1 from jsonb_array_elements(backup_deposits) as items(item)
    where not exists (select 1 from public.members m where m.id = (item->>'memberId')::uuid and m.mess_id = current_mess)
      and not exists (select 1 from jsonb_array_elements(backup_members) as member_items(m) where m->>'id' = item->>'memberId')
  ) then
    raise exception 'Every meal and deposit must refer to a member in this backup or current mess';
  end if;

  insert into public.members (id, name, avatar, created_at, joined_at, user_id, mess_id, profile_id, deleted_at, delete_expires_at, sort_order)
  select x.id, x.name, x.avatar, coalesce(x."createdAt", now()), coalesce(x."joinedAt", x."createdAt", now()),
         auth.uid(), current_mess,
         (select p.id from public.profiles p
          where p.id = x."profileId" and p.mess_id = current_mess
            and not exists (select 1 from public.members linked where linked.mess_id = current_mess and linked.profile_id = p.id)
            and not exists (
              select 1 from jsonb_to_recordset(backup_members) as incoming(id uuid, "profileId" uuid)
              where incoming."profileId" = x."profileId" and incoming.id < x.id
            )),
         x."deletedAt", x."deleteExpiresAt", coalesce(x."sortOrder", 0)
  from jsonb_to_recordset(backup_members) as x(
    id uuid, name text, avatar text, "profileId" uuid, "createdAt" timestamptz,
    "joinedAt" timestamptz, "deletedAt" timestamptz, "deleteExpiresAt" timestamptz, "sortOrder" integer
  )
  on conflict (id) do nothing;
  get diagnostics imported_members = row_count;

  insert into public.cycles (id, user_id, name, status, started_at, closed_at, finalized_at, members_snapshot, settlement_snapshot, utility_split_policy, mess_id)
  select x.id, auth.uid(), x.name, x.status, coalesce(x."startedAt", now()), x."closedAt", x."finalizedAt",
         x."membersSnapshot", x."settlementSnapshot", coalesce(x."utilitySplitPolicy", 'prorated'), current_mess
  from jsonb_to_recordset(backup_cycles) as x(
    id uuid, name text, status text, "startedAt" timestamptz, "closedAt" timestamptz,
    "finalizedAt" timestamptz, "membersSnapshot" jsonb, "settlementSnapshot" jsonb, "utilitySplitPolicy" text
  )
  on conflict (id) do nothing;
  get diagnostics imported_cycles = row_count;

  insert into public.expenses (id, amount, description, type, shopped_by, shopped_by_member_id, date, created_at, updated_at, user_id, cycle_id, mess_id)
  select x.id, x.amount, x.description, x.type, coalesce(x."shoppedBy", 'Unknown'),
         case when exists (select 1 from public.members m where m.id = x."shoppedByMemberId" and m.mess_id = current_mess) then x."shoppedByMemberId" else null end,
         coalesce(x.date, current_date), coalesce(x."createdAt", now()), now(), auth.uid(), x."cycleId", current_mess
  from jsonb_to_recordset(backup_expenses) as x(
    id uuid, "cycleId" uuid, amount numeric, description text, type text, date date,
    "shoppedBy" text, "shoppedByMemberId" uuid, "createdAt" timestamptz
  )
  on conflict (id) do nothing;
  get diagnostics imported_expenses = row_count;

  insert into public.meal_logs (id, member_id, date, count, created_at, updated_at, user_id, cycle_id, mess_id)
  select x.id, x."memberId", x.date, x.count, coalesce(x."createdAt", now()), now(), auth.uid(), x."cycleId", current_mess
  from jsonb_to_recordset(backup_meal_logs) as x(
    id uuid, "cycleId" uuid, "memberId" uuid, date date, count numeric, "createdAt" timestamptz
  )
  on conflict do nothing;
  get diagnostics imported_meal_logs = row_count;

  insert into public.cycle_deposits (id, user_id, cycle_id, member_id, amount, note, created_at, mess_id, kind)
  select x.id, auth.uid(), x."cycleId", x."memberId", x.amount, x.note, coalesce(x."createdAt", now()), current_mess,
         coalesce(x.kind, case when x.amount < 0 then 'refund' else 'deposit' end)
  from jsonb_to_recordset(backup_deposits) as x(
    id uuid, "cycleId" uuid, "memberId" uuid, amount numeric, kind text, note text, "createdAt" timestamptz
  )
  on conflict (id) do nothing;
  get diagnostics imported_deposits = row_count;

  if backup_input->'mess' is not null then
    if jsonb_typeof(backup_input->'mess') <> 'object' then
      raise exception 'The backup contains invalid mess settings';
    end if;
    backup_timezone := backup_input#>>'{mess,timezone}';
    backup_utility_policy := backup_input#>>'{mess,utilitySplitPolicy}';
    if backup_timezone is null or not exists (select 1 from pg_timezone_names where name = backup_timezone) then
      raise exception 'The backup contains an invalid mess time zone';
    end if;
    if backup_utility_policy not in ('equal', 'prorated') then
      raise exception 'The backup contains an invalid utility split policy';
    end if;
    update public.messes
    set timezone = backup_timezone,
        utility_split_policy = backup_utility_policy,
        updated_at = now()
    where id = current_mess;
    update public.cycles
    set utility_split_policy = backup_utility_policy
    where mess_id = current_mess and status = 'active';
  end if;

  return jsonb_build_object(
    'members', imported_members, 'cycles', imported_cycles,
    'expenses', imported_expenses, 'mealLogs', imported_meal_logs,
    'deposits', imported_deposits
  );
end;
$$;

revoke all on function public.import_mess_backup(jsonb) from public, anon;
grant execute on function public.import_mess_backup(jsonb) to authenticated;

notify pgrst, 'reload schema';

