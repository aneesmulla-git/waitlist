-- ============================================================
-- Usha Dining waitlist — run once in Supabase → SQL Editor
-- ============================================================

create extension if not exists pgcrypto;

-- Staff allowlist: only these logged-in users can see/manage the waitlist
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.waitlist (
  id          uuid primary key default gen_random_uuid(),
  ticket_no   int,
  name        text not null check (char_length(name) between 1 and 60),
  phone       text not null check (phone ~ '^[0-9]{10,15}$'),
  party_size  int  not null check (party_size between 1 and 30),
  seating     text not null default 'any' check (seating in ('any','indoor','outdoor')),
  note        text check (char_length(note) <= 200),
  status      text not null default 'waiting'
              check (status in ('waiting','notified','seated','cancelled','no_show')),
  source      text not null default 'host' check (source in ('host','self')),
  created_at  timestamptz not null default now(),
  notified_at timestamptz,
  closed_at   timestamptz
);
create index if not exists waitlist_status_created on public.waitlist (status, created_at);
create index if not exists waitlist_created on public.waitlist (created_at);

create table if not exists public.settings (
  id                     int primary key default 1 check (id = 1),
  minutes_per_party      int not null default 8 check (minutes_per_party between 1 and 120),
  accepting_self_checkin boolean not null default true,
  restaurant_phone       text
);
insert into public.settings (id) values (1) on conflict do nothing;

-- Ticket numbers restart at #1 every day (India time)
create or replace function public.set_ticket_no() returns trigger
language plpgsql as $$
begin
  perform pg_advisory_xact_lock(424242);
  select coalesce(max(ticket_no), 0) + 1 into new.ticket_no
  from public.waitlist
  where (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date;
  return new;
end $$;
drop trigger if exists trg_ticket_no on public.waitlist;
create trigger trg_ticket_no before insert on public.waitlist
for each row execute function public.set_ticket_no();

-- ---------- Row level security ----------
alter table public.staff    enable row level security;
alter table public.waitlist enable row level security;
alter table public.settings enable row level security;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

drop policy if exists staff_waitlist on public.waitlist;
create policy staff_waitlist on public.waitlist for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists staff_settings on public.settings;
create policy staff_settings on public.settings for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists staff_self on public.staff;
create policy staff_self on public.staff for select to authenticated
  using (user_id = auth.uid());

-- ---------- Public functions for guests (no login) ----------
-- Guests only ever see their own ticket, by its unguessable id. No phone numbers exposed.
create or replace function public.get_ticket(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', w.id, 'ticket_no', w.ticket_no,
    'first_name', split_part(trim(w.name), ' ', 1),
    'party_size', w.party_size, 'seating', w.seating, 'status', w.status,
    'created_at', w.created_at, 'notified_at', w.notified_at,
    'ahead', (select count(*) from public.waitlist x
              where x.status = 'waiting' and x.created_at < w.created_at),
    'minutes_per_party', s.minutes_per_party,
    'restaurant_phone', s.restaurant_phone)
  from public.waitlist w cross join public.settings s
  where w.id = p_id and s.id = 1;
$$;

create or replace function public.queue_status() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'waiting', (select count(*) from public.waitlist where status = 'waiting'),
    'minutes_per_party', s.minutes_per_party,
    'accepting_self_checkin', s.accepting_self_checkin)
  from public.settings s where s.id = 1;
$$;

create or replace function public.join_queue(p_name text, p_phone text, p_party_size int, p_seating text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not (select accepting_self_checkin from public.settings where id = 1) then
    raise exception 'not_accepting';
  end if;
  insert into public.waitlist (name, phone, party_size, seating, source)
  values (trim(p_name), p_phone, p_party_size, coalesce(p_seating, 'any'), 'self')
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.leave_queue(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.waitlist set status = 'cancelled', closed_at = now()
  where id = p_id and status in ('waiting','notified');
$$;

revoke all on function public.get_ticket(uuid), public.queue_status(),
  public.join_queue(text,text,int,text), public.leave_queue(uuid) from public;
grant execute on function public.get_ticket(uuid), public.queue_status(),
  public.join_queue(text,text,int,text), public.leave_queue(uuid) to anon, authenticated;

-- ============================================================
-- AFTER creating the host login in Authentication → Users, run:
--   insert into public.staff (user_id)
--   select id from auth.users where email = 'host@ushadining.com';
-- ============================================================
