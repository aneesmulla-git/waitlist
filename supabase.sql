-- ============================================================
-- Waitlist — multi-restaurant database setup
-- Run once in Supabase → SQL Editor (safe to re-run)
-- ============================================================

create extension if not exists pgcrypto;

-- One row per restaurant (your customer)
create table if not exists public.restaurants (
  id                     uuid primary key default gen_random_uuid(),
  slug                   text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name                   text not null check (char_length(name) between 1 and 60),
  short_name             text check (char_length(short_name) <= 2),
  brand_color            text not null default '#6E1B26' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  phone                  text check (char_length(phone) <= 20),
  minutes_per_party      int  not null default 8 check (minutes_per_party between 1 and 120),
  accepting_self_checkin boolean not null default true,
  active                 boolean not null default true,
  created_at             timestamptz not null default now()
);

-- Which login belongs to which restaurant (one restaurant per login)
create table if not exists public.staff (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade
);

create or replace function public.my_restaurant_id() returns uuid
language sql stable security definer set search_path = public as $$
  select restaurant_id from public.staff where user_id = auth.uid();
$$;

create table if not exists public.waitlist (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null default public.my_restaurant_id()
                references public.restaurants(id) on delete cascade,
  ticket_no     int,
  name          text not null check (char_length(name) between 1 and 60),
  phone         text not null check (phone ~ '^[0-9]{10,15}$'),
  party_size    int  not null check (party_size between 1 and 30),
  seating       text not null default 'any' check (seating in ('any','indoor','outdoor')),
  note          text check (char_length(note) <= 200),
  status        text not null default 'waiting'
                check (status in ('waiting','notified','seated','cancelled','no_show')),
  source        text not null default 'host' check (source in ('host','self')),
  created_at    timestamptz not null default now(),
  notified_at   timestamptz,
  closed_at     timestamptz
);
create index if not exists waitlist_rest_status on public.waitlist (restaurant_id, status, created_at);
create index if not exists waitlist_rest_created on public.waitlist (restaurant_id, created_at);

-- Ticket numbers restart at #1 every day (India time), per restaurant
create or replace function public.set_ticket_no() returns trigger
language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.restaurant_id::text));
  select coalesce(max(ticket_no), 0) + 1 into new.ticket_no
  from public.waitlist
  where restaurant_id = new.restaurant_id
    and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date;
  return new;
end $$;
drop trigger if exists trg_ticket_no on public.waitlist;
create trigger trg_ticket_no before insert on public.waitlist
for each row execute function public.set_ticket_no();

-- ---------- Row level security: staff only see their own restaurant ----------
alter table public.restaurants enable row level security;
alter table public.staff       enable row level security;
alter table public.waitlist    enable row level security;

drop policy if exists own_waitlist on public.waitlist;
create policy own_waitlist on public.waitlist for all to authenticated
  using (restaurant_id = public.my_restaurant_id())
  with check (restaurant_id = public.my_restaurant_id());

drop policy if exists own_restaurant_read on public.restaurants;
create policy own_restaurant_read on public.restaurants for select to authenticated
  using (id = public.my_restaurant_id());
drop policy if exists own_restaurant_update on public.restaurants;
create policy own_restaurant_update on public.restaurants for update to authenticated
  using (id = public.my_restaurant_id()) with check (id = public.my_restaurant_id());

drop policy if exists staff_self on public.staff;
create policy staff_self on public.staff for select to authenticated
  using (user_id = auth.uid());

-- Table access for logged-in staff (rows are still limited by the policies above)
grant usage on schema public to anon, authenticated;
revoke all on public.waitlist, public.restaurants, public.staff from anon;
grant select, insert, update, delete on public.waitlist to authenticated;
grant select on public.restaurants, public.staff to authenticated;

-- Staff may edit their restaurant's display settings, but not its slug or active flag
revoke update on public.restaurants from authenticated;
grant update (name, short_name, brand_color, phone, minutes_per_party, accepting_self_checkin)
  on public.restaurants to authenticated;

-- ---------- Public functions for guests (no login) ----------
create or replace function public.brand_json(r public.restaurants) returns json
language sql stable as $$
  select json_build_object('id', r.id, 'slug', r.slug, 'name', r.name, 'short_name', r.short_name,
    'brand_color', r.brand_color, 'phone', r.phone,
    'minutes_per_party', r.minutes_per_party, 'accepting_self_checkin', r.accepting_self_checkin);
$$;

-- A guest sees only their own ticket (by its unguessable id). No phone numbers exposed.
create or replace function public.get_ticket(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', w.id, 'ticket_no', w.ticket_no,
    'first_name', split_part(trim(w.name), ' ', 1),
    'party_size', w.party_size, 'seating', w.seating, 'status', w.status,
    'created_at', w.created_at, 'notified_at', w.notified_at,
    'ahead', (select count(*) from public.waitlist x
              where x.restaurant_id = w.restaurant_id and x.status = 'waiting'
                and x.created_at < w.created_at),
    'restaurant', public.brand_json(r))
  from public.waitlist w join public.restaurants r on r.id = w.restaurant_id
  where w.id = p_id;
$$;

create or replace function public.queue_status(p_slug text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'waiting', (select count(*) from public.waitlist w where w.restaurant_id = r.id and w.status = 'waiting'),
    'restaurant', public.brand_json(r))
  from public.restaurants r where r.slug = lower(p_slug) and r.active;
$$;

create or replace function public.join_queue(p_slug text, p_name text, p_phone text, p_party_size int, p_seating text)
returns uuid language plpgsql security definer set search_path = public as $$
declare r public.restaurants; v_id uuid;
begin
  select * into r from public.restaurants where slug = lower(p_slug) and active;
  if r.id is null then raise exception 'not_found'; end if;
  if not r.accepting_self_checkin then raise exception 'not_accepting'; end if;
  insert into public.waitlist (restaurant_id, name, phone, party_size, seating, source)
  values (r.id, trim(p_name), p_phone, p_party_size, coalesce(p_seating, 'any'), 'self')
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.leave_queue(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.waitlist set status = 'cancelled', closed_at = now()
  where id = p_id and status in ('waiting','notified');
$$;

revoke all on function public.get_ticket(uuid), public.queue_status(text),
  public.join_queue(text,text,text,int,text), public.leave_queue(uuid) from public;
grant execute on function public.get_ticket(uuid), public.queue_status(text),
  public.join_queue(text,text,text,int,text), public.leave_queue(uuid) to anon, authenticated;

-- ============================================================
-- ADD A RESTAURANT (repeat for each customer)
-- 1) Authentication → Users → Add user (their host email + password, tick Auto Confirm)
-- 2) Run, editing the values:
--
--   with r as (
--     insert into public.restaurants (slug, name, short_name, brand_color, phone)
--     values ('usha-dining', 'Usha Dining', 'U', '#6E1B26', '+919876543210')
--     returning id
--   )
--   insert into public.staff (user_id, restaurant_id)
--   select u.id, r.id from auth.users u, r where u.email = 'host@ushadining.com';
--
-- Extra logins for the same restaurant:
--   insert into public.staff (user_id, restaurant_id)
--   select u.id, r.id from auth.users u, public.restaurants r
--   where u.email = 'manager@ushadining.com' and r.slug = 'usha-dining';
-- ============================================================
