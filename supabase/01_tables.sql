-- MealTrack consolidated schema: tables and all final columns.
-- Run files in numeric order on a fresh Supabase project.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null default 'member' check (role in ('member', 'coordinator', 'manager')),
  mess_id uuid,
  picture_url text,
  reminder_time time not null default '22:00',
  notification_preferences jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists notification_preferences jsonb;

-- mess_id is constrained below because messes.creator_id points back to profiles.
create table if not exists public.messes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  creator_id uuid references public.profiles(id) on delete set null,
  timezone text not null default 'Asia/Dhaka',
  utility_split_policy text not null default 'equal' check (utility_split_policy in ('equal', 'prorated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.messes add column if not exists timezone text not null default 'Asia/Dhaka';
alter table public.messes add column if not exists utility_split_policy text not null default 'equal';
alter table public.messes drop constraint if exists messes_utility_split_policy_check;
alter table public.messes add constraint messes_utility_split_policy_check
  check (utility_split_policy in ('equal', 'prorated'));

-- Final migration state removed the obsolete code-based onboarding column.
alter table public.messes drop column if exists invite_code;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_mess_id_fkey' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_mess_id_fkey
      foreign key (mess_id) references public.messes(id) on delete set null;
  end if;
end $$;

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  avatar text,
  created_at timestamptz default now(),
  joined_at timestamptz,
  user_id uuid references auth.users(id) on delete set null,
  mess_id uuid references public.messes(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz,
  delete_expires_at timestamptz,
  sort_order integer default 0
);

-- joined_at tracks the current membership period after a member is restored.
-- Existing members retain their original creation date as their first join.
alter table public.members add column if not exists joined_at timestamptz;
update public.members set joined_at = coalesce(created_at, now()) where joined_at is null;
alter table public.members alter column joined_at set default now();
alter table public.members alter column joined_at set not null;

create table if not exists public.cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  status text not null check (status in ('active', 'pending', 'closed')),
  started_at timestamptz not null default now(),
  closed_at timestamptz,
  finalized_at timestamptz,
  members_snapshot jsonb,
  utility_split_policy text not null default 'prorated' check (utility_split_policy in ('equal', 'prorated')),
  created_at timestamptz not null default now(),
  mess_id uuid references public.messes(id) on delete set null,
  deleted_at timestamptz,
  delete_expires_at timestamptz
);

alter table public.cycles
  add column if not exists settlement_snapshot jsonb;

-- Existing cycles retain the prior prorated calculation. New cycles snapshot
-- the mess policy in start_new_cycle.
alter table public.cycles add column if not exists utility_split_policy text not null default 'prorated';
alter table public.cycles drop constraint if exists cycles_utility_split_policy_check;
alter table public.cycles add constraint cycles_utility_split_policy_check
  check (utility_split_policy in ('equal', 'prorated'));

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  amount decimal(10, 2) not null,
  description text not null,
  type text not null check (type in ('meal', 'utility')),
  shopped_by text not null,
  shopped_by_member_id uuid references public.members(id) on delete set null,
  date date default current_date,
  created_at timestamptz default now(),
  user_id uuid references auth.users(id) on delete set null,
  cycle_id uuid references public.cycles(id) on delete cascade,
  mess_id uuid references public.messes(id) on delete set null,
  deleted_at timestamptz,
  delete_expires_at timestamptz
);

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'expenses' and column_name = 'paid_by')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'expenses' and column_name = 'shopped_by') then
    alter table public.expenses rename column paid_by to shopped_by;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'expenses' and column_name = 'paid_by_member_id')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'expenses' and column_name = 'shopped_by_member_id') then
    alter table public.expenses rename column paid_by_member_id to shopped_by_member_id;
  end if;
  if to_regclass('public.expenses_paid_by_member_id_idx') is not null and to_regclass('public.expenses_shopped_by_member_id_idx') is null then
    alter index public.expenses_paid_by_member_id_idx rename to expenses_shopped_by_member_id_idx;
  end if;
end $$;

alter table public.expenses add column if not exists shopped_by_member_id uuid references public.members(id) on delete set null;
alter table public.expenses drop column if exists profile_id;

alter table public.expenses
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  date date not null,
  count decimal(4, 2) not null default 0,
  created_at timestamptz default now(),
  user_id uuid references auth.users(id) on delete set null,
  cycle_id uuid references public.cycles(id) on delete cascade,
  mess_id uuid references public.messes(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null,
  constraint meal_logs_member_id_date_cycle_key unique (member_id, date, cycle_id)
);

alter table public.meal_logs
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'meal_logs_count_nonnegative_check' and conrelid = 'public.meal_logs'::regclass) then
    alter table public.meal_logs add constraint meal_logs_count_nonnegative_check check (count >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'expenses_amount_nonzero_check' and conrelid = 'public.expenses'::regclass) then
    alter table public.expenses add constraint expenses_amount_nonzero_check check (amount <> 0);
  end if;
end $$;

-- Requests describe future meal absences only. They never alter the actual
-- meal_logs ledger, so an already-recorded lunch remains intact when a member
-- requests dinner off later that day.
create table if not exists public.meal_off_requests (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  cycle_id uuid not null references public.cycles(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  requested_by_profile_id uuid not null references public.profiles(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  meal_period text not null default 'all_day' check (meal_period in ('all_day', 'lunch', 'dinner')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'cancelled')),
  note text,
  reviewed_by_profile_id uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meal_off_requests_date_range_check check (end_date >= start_date),
  constraint meal_off_requests_review_check check (
    (status in ('approved', 'declined') and reviewed_by_profile_id is not null and reviewed_at is not null)
    or status not in ('approved', 'declined')
  )
);

create table if not exists public.cycle_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  cycle_id uuid not null references public.cycles(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  amount numeric not null,
  note text,
  created_at timestamptz not null default now(),
  mess_id uuid references public.messes(id) on delete set null
);

-- Deposit behavior is explicit; note remains user-facing free text.
alter table public.cycle_deposits add column if not exists kind text;
update public.cycle_deposits
set kind = case
  when lower(trim(coalesce(note, ''))) like 'carry-forward%'
    or lower(trim(coalesce(note, ''))) = 'opening balance' then 'carry_forward'
  when lower(coalesce(note, '')) like '%correction%' then 'correction'
  when amount < 0
    or lower(coalesce(note, '')) ~ '(refund|deduct)' then 'refund'
  else 'deposit'
end
where kind is null;
alter table public.cycle_deposits alter column kind set default 'deposit';
alter table public.cycle_deposits alter column kind set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'cycle_deposits_kind_check'
      and conrelid = 'public.cycle_deposits'::regclass
  ) then
    alter table public.cycle_deposits add constraint cycle_deposits_kind_check
      check (kind in ('deposit', 'refund', 'carry_forward', 'correction'));
  end if;
end $$;

-- user_id already identifies the actor; profile_id duplicated the same auth UUID.
alter table public.cycle_deposits drop column if exists profile_id;

create table if not exists public.changelog_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  cycle_id uuid references public.cycles(id) on delete cascade,
  entity_type text not null check (entity_type in ('member', 'expense', 'meal_log', 'deposit')),
  entity_id uuid not null,
  action text not null check (action in ('create', 'update', 'delete')),
  title text not null,
  changes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  mess_id uuid references public.messes(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null
);

alter table public.changelog_entries
  add column if not exists batch_key text;

alter table public.changelog_entries alter column cycle_id drop not null;

-- Migrate the stored expense category from `fixed` to `utility` for existing databases.
do $$
declare
  old_type_constraint text;
begin
  for old_type_constraint in
    select conname
    from pg_constraint
    where conrelid = 'public.expenses'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%type%'
      and pg_get_constraintdef(oid) ilike '%fixed%'
  loop
    execute format('alter table public.expenses drop constraint %I', old_type_constraint);
  end loop;

  update public.expenses set type = 'utility' where type = 'fixed';

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.expenses'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%type%'
      and pg_get_constraintdef(oid) ilike '%utility%'
  ) then
    alter table public.expenses
      add constraint expenses_type_check check (type in ('meal', 'utility'));
  end if;
end $$;

update public.changelog_entries
set title = replace(title, 'fixed expense', 'utility expense'),
    changes = (
      select coalesce(jsonb_agg(
        case when change->>'field' = 'type' then
          change
          || case when change->>'value' = 'fixed' then jsonb_build_object('value', 'utility') else '{}'::jsonb end
          || case when change->>'from' = 'fixed' then jsonb_build_object('from', 'utility') else '{}'::jsonb end
          || case when change->>'to' = 'fixed' then jsonb_build_object('to', 'utility') else '{}'::jsonb end
        else change end
        order by ordinal
      ), '[]'::jsonb)
      from jsonb_array_elements(public.changelog_entries.changes) with ordinality as item(change, ordinal)
    )
where entity_type = 'expense'
  and (title like '%fixed expense%' or changes::text ilike '%fixed%');

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null,
  content text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  mess_id uuid references public.messes(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null
);

create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  token text not null unique,
  is_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  mess_id uuid references public.messes(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  audience text not null check (audience in ('main', 'shared')),
  share_token text,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  mess_id uuid references public.messes(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null
);

create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  type text not null check (type in ('meal_log_reminder', 'notice_posted', 'deposit_recorded', 'settlement_pending', 'meal_off_request_submitted', 'meal_off_request_decided')),
  dedupe_key text not null,
  sent_at timestamptz not null default now(),
  mess_id uuid references public.messes(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null
);

create table if not exists public.member_invites (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  target_member_id uuid references public.members(id) on delete set null,
  created_by_profile_id uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  claimed_by_profile_id uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint member_invites_claim_consistency check ((claimed_at is null and claimed_by_profile_id is null) or (claimed_at is not null and claimed_by_profile_id is not null))
);
