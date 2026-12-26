-- ============================================================
-- Nirog Desk: database setup for many clinics
-- Run once in Supabase > SQL Editor. Safe to run again.
-- Every table and function starts with "clinic", so it does not
-- clash with other apps in the same project.
-- ============================================================
create extension if not exists pgcrypto;

-- ---------- Tables ----------
create table if not exists public.clinics (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name         jsonb not null,                       -- {"en":"","hi":"","mr":""}
  tagline      jsonb not null default '{}',
  about        jsonb not null default '{}',
  address      jsonb not null default '{}',
  phone        text check (char_length(phone) <= 20),
  whatsapp     text check (whatsapp ~ '^[0-9]{10,15}$'),
  email        text check (char_length(email) <= 120),
  map_url      text check (map_url ~* '^https://' and char_length(map_url) <= 600),
  color        text not null default '#0B5563' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  logo         text check (logo like 'data:image/%' and char_length(logo) <= 120000),
  reg_no       text check (char_length(reg_no) <= 60),
  reg_expiry   date,
  gstin        text check (char_length(gstin) <= 20),
  upi_id       text check (upi_id ~ '^[A-Za-z0-9._-]+@[A-Za-z0-9.-]+$'),
  default_lang text not null default 'mr' check (default_lang in ('en','hi','mr')),
  auto_confirm boolean not null default false,
  booking_on   boolean not null default true,
  booking_days int not null default 14 check (booking_days between 1 and 60),
  notice       jsonb not null default '{}',
  compliance   jsonb not null default '{}',
  rates_changed_at timestamptz,
  active       boolean not null default true,        -- you control these three, not the clinic
  plan         text not null default 'trial' check (plan in ('trial','monthly','yearly','lifetime')),
  paid_until   date,
  created_at   timestamptz not null default now()
);

create table if not exists public.clinic_doctors (
  id            uuid primary key default gen_random_uuid(),
  clinic_id     uuid not null references public.clinics(id) on delete cascade,
  name          jsonb not null,
  speciality    jsonb not null default '{}',
  qualification text check (char_length(qualification) <= 160),
  reg_no        text check (char_length(reg_no) <= 60),
  photo         text check (photo like 'data:image/%' and char_length(photo) <= 120000),
  schedule      jsonb not null default '{}',         -- {"1":[["10:00","13:00"]]}, 0 = Sunday
  slot_minutes  int not null default 15 check (slot_minutes between 5 and 120),
  leaves        jsonb not null default '[]',         -- ["2026-12-31"]
  active        boolean not null default true,
  sort          int not null default 0
);

create table if not exists public.clinic_services (
  id         uuid primary key default gen_random_uuid(),
  clinic_id  uuid not null references public.clinics(id) on delete cascade,
  name       jsonb not null,
  category   text not null default 'other',
  price      numeric(10,2) not null default 0 check (price >= 0),
  published  boolean not null default true,
  bookable   boolean not null default false,
  sort       int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.clinic_price_log (
  id         bigint generated always as identity primary key,
  clinic_id  uuid not null references public.clinics(id) on delete cascade,
  service_id uuid,
  name       jsonb not null,
  old_price  numeric(10,2),
  new_price  numeric(10,2),
  changed_by uuid,
  changed_at timestamptz not null default now()
);

create table if not exists public.clinic_staff (
  id        uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  email     text not null check (email = lower(email) and email like '%_@_%'),
  role      text not null default 'reception' check (role in ('owner','doctor','reception')),
  user_id   uuid unique references auth.users(id) on delete set null
);
create unique index if not exists clinic_staff_email on public.clinic_staff (email);

create table if not exists public.clinic_platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.clinic_patients (
  id         uuid primary key default gen_random_uuid(),
  clinic_id  uuid not null references public.clinics(id) on delete cascade,
  patient_no int,
  name       text not null check (char_length(name) between 1 and 80),
  phone      text not null check (phone ~ '^[0-9]{10,15}$'),
  sex        text check (sex in ('F','M','O')),
  birth_year int check (birth_year between 1900 and 2100),
  address    text check (char_length(address) <= 300),
  lang       text not null default 'mr' check (lang in ('en','hi','mr')),
  follow_up  date,
  created_at timestamptz not null default now()
);
create index if not exists clinic_patients_phone on public.clinic_patients (clinic_id, phone);

create table if not exists public.clinic_appointments (
  id         uuid primary key default gen_random_uuid(),
  clinic_id  uuid not null references public.clinics(id) on delete cascade,
  doctor_id  uuid not null references public.clinic_doctors(id) on delete cascade,
  service_id uuid references public.clinic_services(id) on delete set null,
  patient_id uuid references public.clinic_patients(id) on delete set null,
  name       text not null check (char_length(name) between 1 and 80),
  phone      text not null check (phone ~ '^[0-9]{10,15}$'),
  date       date not null,
  time       text check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),   -- empty for walk-ins
  status     text not null default 'confirmed'
             check (status in ('requested','confirmed','arrived','in_consult','done','cancelled','no_show')),
  token_no   int,
  source     text not null default 'desk' check (source in ('web','desk','walkin')),
  lang       text not null default 'mr' check (lang in ('en','hi','mr')),
  note       text check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists clinic_appt_day on public.clinic_appointments (clinic_id, date);
-- The database itself refuses to give one time to two people
create unique index if not exists clinic_appt_slot on public.clinic_appointments (clinic_id, doctor_id, date, time)
  where time is not null and status not in ('cancelled','no_show');

-- Medical notes sit apart from the patient list, so reception can't read them
create table if not exists public.clinic_visits (
  id             uuid primary key default gen_random_uuid(),
  clinic_id      uuid not null references public.clinics(id) on delete cascade,
  patient_id     uuid not null references public.clinic_patients(id) on delete cascade,
  doctor_id      uuid references public.clinic_doctors(id) on delete set null,
  appointment_id uuid references public.clinic_appointments(id) on delete set null,
  date           date not null default (now() at time zone 'Asia/Kolkata')::date,
  vitals         jsonb not null default '{}',
  allergies      text check (char_length(allergies) <= 500),
  complaint      text check (char_length(complaint) <= 2000),
  diagnosis      text check (char_length(diagnosis) <= 2000),
  medicines      jsonb not null default '[]',
  advice         text check (char_length(advice) <= 2000),
  follow_up      date,
  created_at     timestamptz not null default now()
);
create index if not exists clinic_visits_patient on public.clinic_visits (patient_id, date);

create table if not exists public.clinic_bills (
  id           uuid primary key default gen_random_uuid(),
  clinic_id    uuid not null references public.clinics(id) on delete cascade,
  kind         text not null default 'bill' check (kind in ('bill','estimate')),
  bill_no      int,
  patient_id   uuid references public.clinic_patients(id) on delete set null,
  patient_name text not null check (char_length(patient_name) between 1 and 80),
  phone        text,
  doctor_id    uuid references public.clinic_doctors(id) on delete set null,
  items        jsonb not null,              -- [{service_id,name:{en,hi,mr},qty,price,listed}]
  discount     numeric(10,2) not null default 0 check (discount >= 0),
  total        numeric(10,2) not null check (total >= 0),
  payments     jsonb not null default '[]', -- [{amount,mode,at}]
  paid         numeric(10,2) not null default 0 check (paid >= 0),
  consent_note text check (char_length(consent_note) <= 300),
  void         boolean not null default false,
  lang         text not null default 'mr' check (lang in ('en','hi','mr')),
  created_at   timestamptz not null default now()
);
create index if not exists clinic_bills_day on public.clinic_bills (clinic_id, created_at);

-- Daily counts for each clinic's website: no cookies, nothing about who visited
create table if not exists public.clinic_stats (
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  day       date not null,
  views     int not null default 0,
  whatsapp  int not null default 0,
  calls     int not null default 0,
  primary key (clinic_id, day)
);

-- Clinics that asked you for a demo on the sales website
create table if not exists public.clinic_leads (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  clinic     text check (char_length(clinic) <= 120),
  phone      text not null check (phone ~ '^[0-9]{10,15}$'),
  email      text check (char_length(email) <= 120),
  city       text check (char_length(city) <= 80),
  kind       text check (char_length(kind) <= 40),
  doctors    text check (char_length(doctors) <= 20),
  needs      jsonb not null default '[]',
  budget     text check (char_length(budget) <= 40),
  message    text check (char_length(message) <= 1000),
  wa_ok      boolean not null default false,
  status     text not null default 'new' check (status in ('new','contacted','demo','won','lost')),
  created_at timestamptz not null default now()
);

-- ---------- Who is asking ----------
create or replace function public.clinic_my_id() returns uuid
language sql stable security definer set search_path = public as $$
  select clinic_id from public.clinic_staff where user_id = auth.uid() $$;
create or replace function public.clinic_my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.clinic_staff where user_id = auth.uid() $$;
create or replace function public.clinic_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.clinic_platform_admins where user_id = auth.uid()) $$;
create or replace function public.clinic_today() returns date
language sql stable set search_path = public as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- New rows belong to the signed-in person's clinic
do $$ declare t text; begin
  foreach t in array array['clinic_doctors','clinic_services','clinic_staff','clinic_patients',
                           'clinic_appointments','clinic_visits','clinic_bills'] loop
    execute format('alter table public.%I alter column clinic_id set default public.clinic_my_id()', t);
  end loop;
end $$;

-- ---------- Automatic numbers and history ----------
create or replace function public.clinic_numbers() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.clinic_id::text || tg_table_name));
  if tg_table_name = 'clinic_patients' then
    select coalesce(max(patient_no),0)+1 into new.patient_no from public.clinic_patients where clinic_id = new.clinic_id;
  elsif tg_table_name = 'clinic_bills' then
    select coalesce(max(bill_no),0)+1 into new.bill_no from public.clinic_bills
     where clinic_id = new.clinic_id and kind = new.kind;
  end if;
  return new;
end $$;
drop trigger if exists clinic_patient_no on public.clinic_patients;
create trigger clinic_patient_no before insert on public.clinic_patients for each row execute function public.clinic_numbers();
drop trigger if exists clinic_bill_no on public.clinic_bills;
create trigger clinic_bill_no before insert on public.clinic_bills for each row execute function public.clinic_numbers();

-- A queue token is given when the patient arrives. It restarts each day for each doctor.
create or replace function public.clinic_token() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('arrived','in_consult') and new.token_no is null then
    perform pg_advisory_xact_lock(hashtext(new.doctor_id::text || new.date::text));
    select coalesce(max(token_no),0)+1 into new.token_no from public.clinic_appointments
     where clinic_id = new.clinic_id and doctor_id = new.doctor_id and date = new.date;
  end if;
  return new;
end $$;
drop trigger if exists clinic_token on public.clinic_appointments;
create trigger clinic_token before insert or update on public.clinic_appointments for each row execute function public.clinic_token();

create or replace function public.clinic_rate_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.clinics where id = old.clinic_id) then
      insert into public.clinic_price_log (clinic_id, service_id, name, old_price, new_price, changed_by)
      values (old.clinic_id, old.id, old.name, old.price, null, auth.uid());
      update public.clinics set rates_changed_at = now() where id = old.clinic_id;
    end if;
    return old;
  end if;
  if tg_op = 'INSERT' or old.price is distinct from new.price then
    insert into public.clinic_price_log (clinic_id, service_id, name, old_price, new_price, changed_by)
    values (new.clinic_id, new.id, new.name, case when tg_op = 'UPDATE' then old.price end, new.price, auth.uid());
  end if;
  if tg_op = 'INSERT' or (old.price, old.name, old.published) is distinct from (new.price, new.name, new.published) then
    update public.clinics set rates_changed_at = now() where id = new.clinic_id;
  end if;
  return new;
end $$;
drop trigger if exists clinic_rate_change on public.clinic_services;
create trigger clinic_rate_change after insert or update or delete on public.clinic_services
for each row execute function public.clinic_rate_change();

-- ---------- Row level security: each clinic sees only its own rows ----------
do $$ declare t text; p record; begin
  foreach t in array array['clinics','clinic_doctors','clinic_services','clinic_price_log','clinic_staff',
      'clinic_platform_admins','clinic_patients','clinic_appointments','clinic_visits','clinic_bills','clinic_stats','clinic_leads'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
  end loop;
end $$;

create policy clinic_read on public.clinics for select to authenticated using (id = public.clinic_my_id());
create policy clinic_edit on public.clinics for update to authenticated
  using (id = public.clinic_my_id() and public.clinic_my_role() = 'owner') with check (id = public.clinic_my_id());

create policy doctors_read on public.clinic_doctors for select to authenticated using (clinic_id = public.clinic_my_id());
create policy doctors_write on public.clinic_doctors for all to authenticated
  using (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner')
  with check (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner');
create policy services_read on public.clinic_services for select to authenticated using (clinic_id = public.clinic_my_id());
create policy services_write on public.clinic_services for all to authenticated
  using (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner')
  with check (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner');
create policy price_log_read on public.clinic_price_log for select to authenticated using (clinic_id = public.clinic_my_id());

create policy staff_owner on public.clinic_staff for select to authenticated
  using (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner');
create policy staff_add on public.clinic_staff for insert to authenticated
  with check (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner');
create policy staff_remove on public.clinic_staff for delete to authenticated
  using (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner' and user_id is distinct from auth.uid());

create policy patients_all on public.clinic_patients for select to authenticated using (clinic_id = public.clinic_my_id());
create policy patients_add on public.clinic_patients for insert to authenticated with check (clinic_id = public.clinic_my_id());
create policy patients_edit on public.clinic_patients for update to authenticated
  using (clinic_id = public.clinic_my_id()) with check (clinic_id = public.clinic_my_id());
create policy patients_delete on public.clinic_patients for delete to authenticated
  using (clinic_id = public.clinic_my_id() and public.clinic_my_role() = 'owner');
create policy appts_all on public.clinic_appointments for all to authenticated
  using (clinic_id = public.clinic_my_id()) with check (clinic_id = public.clinic_my_id());
create policy visits_all on public.clinic_visits for all to authenticated
  using (clinic_id = public.clinic_my_id() and public.clinic_my_role() in ('owner','doctor'))
  with check (clinic_id = public.clinic_my_id() and public.clinic_my_role() in ('owner','doctor'));
create policy bills_all on public.clinic_bills for all to authenticated
  using (clinic_id = public.clinic_my_id()) with check (clinic_id = public.clinic_my_id());

create policy stats_read on public.clinic_stats for select to authenticated using (clinic_id = public.clinic_my_id());
create policy leads_read on public.clinic_leads for select to authenticated using (public.clinic_is_admin());
create policy leads_edit on public.clinic_leads for update to authenticated
  using (public.clinic_is_admin()) with check (public.clinic_is_admin());

grant usage on schema public to anon, authenticated;
grant update (status) on public.clinic_leads to authenticated;
grant select on public.clinics, public.clinic_price_log, public.clinic_stats, public.clinic_leads to authenticated;
-- Clinics can edit their profile, but not their web address, plan, expiry or on/off switch
grant update (name, tagline, about, address, phone, whatsapp, email, map_url, color, logo, reg_no, reg_expiry, gstin,
  upi_id, default_lang, auto_confirm, booking_on, booking_days, notice, compliance) on public.clinics to authenticated;
grant select, insert, update, delete on public.clinic_doctors, public.clinic_services,
  public.clinic_patients, public.clinic_appointments to authenticated;
-- Bills and medical notes are never deleted. A wrong bill is cancelled and stays on record.
grant select, insert on public.clinic_bills, public.clinic_visits to authenticated;
grant update (payments, paid, void) on public.clinic_bills to authenticated;
grant update (vitals, allergies, complaint, diagnosis, medicines, advice, follow_up) on public.clinic_visits to authenticated;
grant select, delete on public.clinic_staff to authenticated;
grant insert (email, role) on public.clinic_staff to authenticated;

-- ---------- Signing in ----------
-- Links a confirmed email address to the clinic that invited it, then says who the person is
create or replace function public.clinic_me() returns json
language plpgsql security definer set search_path = public as $$
declare v_mail text;
begin
  if auth.uid() is null then return null; end if;
  select lower(email) into v_mail from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if v_mail is not null and public.clinic_my_id() is null then
    update public.clinic_staff set user_id = auth.uid() where email = v_mail and user_id is null;
  end if;
  return json_build_object('clinic_id', public.clinic_my_id(), 'role', public.clinic_my_role(),
    'is_admin', public.clinic_is_admin(), 'email', v_mail);
end $$;

-- ---------- What the public can see and do, without signing in ----------
create or replace function public.clinic_site(p_slug text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'clinic', to_jsonb(c) - array['compliance','plan','paid_until','active','created_at','auto_confirm'],
    'services', (select coalesce(json_agg(json_build_object('id',s.id,'name',s.name,'category',s.category,
        'price',s.price,'bookable',s.bookable,'sort',s.sort) order by s.sort, s.name->>'en'), '[]')
      from public.clinic_services s where s.clinic_id = c.id and s.published),
    'doctors', (select coalesce(json_agg(json_build_object('id',d.id,'name',d.name,'speciality',d.speciality,
        'qualification',d.qualification,'reg_no',d.reg_no,'photo',d.photo,'schedule',d.schedule,
        'slot_minutes',d.slot_minutes,'leaves',d.leaves) order by d.sort), '[]')
      from public.clinic_doctors d where d.clinic_id = c.id and d.active))
  from public.clinics c where c.slug = lower(p_slug) and c.active $$;

create or replace function public.clinic_taken(p_slug text, p_doctor uuid, p_date date) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(a.time), '[]') from public.clinic_appointments a
  join public.clinics c on c.id = a.clinic_id
  where c.slug = lower(p_slug) and a.doctor_id = p_doctor and a.date = p_date
    and a.time is not null and a.status not in ('cancelled','no_show') $$;

create or replace function public.clinic_book(p_slug text, p_doctor uuid, p_service uuid, p_date date, p_time text,
  p_name text, p_phone text, p_note text, p_lang text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c public.clinics; d public.clinic_doctors; v_id uuid; v_ok boolean; v_min int;
begin
  select * into c from public.clinics where slug = lower(p_slug) and active;
  if c.id is null then raise exception 'not_found'; end if;
  if not c.booking_on then raise exception 'booking_off'; end if;
  select * into d from public.clinic_doctors where id = p_doctor and clinic_id = c.id and active;
  if d.id is null then raise exception 'not_found'; end if;
  if p_time is null or p_time !~ '^[0-2][0-9]:[0-5][0-9]$' then raise exception 'bad_slot'; end if;
  if p_date < public.clinic_today() or p_date > public.clinic_today() + c.booking_days
     or (p_date + p_time::time) <= (now() at time zone 'Asia/Kolkata')
     or d.leaves ? p_date::text then raise exception 'bad_slot'; end if;
  -- The time must fall on one of this doctor's real slots
  v_min := split_part(p_time,':',1)::int * 60 + split_part(p_time,':',2)::int;
  select exists (
    select 1 from (
      select split_part(w->>0,':',1)::int*60 + split_part(w->>0,':',2)::int as a,
             split_part(w->>1,':',1)::int*60 + split_part(w->>1,':',2)::int as b
      from jsonb_array_elements(coalesce(d.schedule -> extract(dow from p_date)::int::text, '[]')) w) x
    where v_min >= a and v_min + d.slot_minutes <= b and (v_min - a) % d.slot_minutes = 0) into v_ok;
  if not v_ok then raise exception 'bad_slot'; end if;
  if p_service is not null and not exists (select 1 from public.clinic_services
     where id = p_service and clinic_id = c.id and published) then p_service := null; end if;
  -- Limits that stop someone filling the diary with false bookings
  perform pg_advisory_xact_lock(hashtext(c.id::text || 'web'));
  if (select count(*) from public.clinic_appointments where clinic_id = c.id and phone = p_phone
      and date >= public.clinic_today() and status in ('requested','confirmed')) >= 3
    then raise exception 'too_many'; end if;
  if (select count(*) from public.clinic_appointments where clinic_id = c.id and source = 'web'
      and created_at > now() - interval '1 hour') >= 60 then raise exception 'busy'; end if;
  begin
    insert into public.clinic_appointments (clinic_id, doctor_id, service_id, name, phone, date, time, status, source, note, lang)
    values (c.id, d.id, p_service, trim(p_name), p_phone, p_date, p_time,
      case when c.auto_confirm then 'confirmed' else 'requested' end, 'web', nullif(trim(p_note),''),
      case when p_lang in ('en','hi','mr') then p_lang else c.default_lang end)
    returning id into v_id;
  exception when unique_violation then raise exception 'slot_taken';
  end;
  return v_id;
end $$;

-- Found only by its long random id. Shows a first name and no phone number.
create or replace function public.clinic_booking(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', a.id, 'slug', c.slug, 'first_name', split_part(trim(a.name),' ',1),
    'date', a.date, 'time', a.time, 'status', a.status, 'token_no', a.token_no,
    'doctor_id', a.doctor_id, 'service_id', a.service_id,
    'serving', (select max(x.token_no) from public.clinic_appointments x where x.clinic_id = a.clinic_id
      and x.doctor_id = a.doctor_id and x.date = a.date and x.status = 'in_consult'),
    'ahead', (select count(*) from public.clinic_appointments x where x.clinic_id = a.clinic_id
      and x.doctor_id = a.doctor_id and x.date = a.date and x.status = 'arrived' and x.token_no < a.token_no))
  from public.clinic_appointments a join public.clinics c on c.id = a.clinic_id
  where a.id = p_id and c.active $$;

create or replace function public.clinic_cancel(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.clinic_appointments set status = 'cancelled'
  where id = p_id and status in ('requested','confirmed') $$;

-- Waiting-room screen: token numbers only, no names
create or replace function public.clinic_board(p_slug text) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('doctor_id', a.doctor_id, 'token_no', a.token_no, 'status', a.status)
    order by a.token_no), '[]')
  from public.clinic_appointments a join public.clinics c on c.id = a.clinic_id
  where c.slug = lower(p_slug) and c.active and a.date = public.clinic_today() and a.status in ('arrived','in_consult') $$;

create or replace function public.clinic_hit(p_slug text, p_kind text) returns void
language sql security definer set search_path = public as $$
  insert into public.clinic_stats as x (clinic_id, day, views, whatsapp, calls)
  select id, public.clinic_today(), (p_kind='view')::int, (p_kind='whatsapp')::int, (p_kind='call')::int
  from public.clinics where slug = lower(p_slug) and active and p_kind in ('view','whatsapp','call')
  on conflict (clinic_id, day) do update set views = x.views + excluded.views,
    whatsapp = x.whatsapp + excluded.whatsapp, calls = x.calls + excluded.calls $$;

create or replace function public.clinic_lead(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.clinic_leads where created_at > now() - interval '1 hour') >= 40 then raise exception 'busy'; end if;
  if jsonb_typeof(coalesce(p->'needs','[]')) <> 'array' or length((p->'needs')::text) > 600 then raise exception 'bad_input'; end if;
  insert into public.clinic_leads (name, clinic, phone, email, city, kind, doctors, needs, budget, message, wa_ok)
  values (trim(p->>'name'), p->>'clinic', p->>'phone', p->>'email', p->>'city', p->>'kind', p->>'doctors',
    coalesce(p->'needs','[]'), p->>'budget', p->>'message', coalesce((p->>'wa_ok')::boolean, false));
end $$;

-- ---------- For you, the seller ----------
create or replace function public.clinic_admin_list() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.clinic_is_admin() then raise exception 'not_allowed'; end if;
  return (select coalesce(json_agg(json_build_object('id',c.id,'slug',c.slug,'name',c.name,'color',c.color,'active',c.active,
    'plan',c.plan,'paid_until',c.paid_until,'created_at',c.created_at,'phone',c.phone,
    'owner',(select min(email) from public.clinic_staff s where s.clinic_id = c.id and s.role = 'owner'),
    'joined',(select bool_or(user_id is not null) from public.clinic_staff s where s.clinic_id = c.id and s.role = 'owner'),
    'services',(select count(*) from public.clinic_services s where s.clinic_id = c.id and s.published),
    'appts_30',(select count(*) from public.clinic_appointments a where a.clinic_id = c.id and a.created_at > now() - interval '30 days'))
    order by c.created_at), '[]') from public.clinics c);
end $$;

create or replace function public.clinic_admin_create(p_slug text, p_name text, p_email text, p_color text, p_plan text, p_paid_until date)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.clinic_is_admin() then raise exception 'not_allowed'; end if;
  insert into public.clinics (slug, name, color, plan, paid_until)
  values (lower(trim(p_slug)), jsonb_build_object('en', trim(p_name)), p_color, p_plan, p_paid_until) returning id into v_id;
  insert into public.clinic_staff (clinic_id, email, role) values (v_id, lower(trim(p_email)), 'owner');
  return v_id;
end $$;

create or replace function public.clinic_admin_update(p_id uuid, p_active boolean, p_plan text, p_paid_until date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.clinic_is_admin() then raise exception 'not_allowed'; end if;
  update public.clinics set active = p_active, plan = p_plan, paid_until = p_paid_until where id = p_id;
end $$;

-- ---------- Who may call what ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'clinic\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
grant execute on function public.clinic_my_id(), public.clinic_my_role(), public.clinic_is_admin(), public.clinic_today(),
  public.clinic_me(), public.clinic_admin_list(), public.clinic_admin_create(text,text,text,text,text,date),
  public.clinic_admin_update(uuid,boolean,text,date) to authenticated;
grant execute on function public.clinic_site(text), public.clinic_taken(text,uuid,date),
  public.clinic_book(text,uuid,uuid,date,text,text,text,text,text), public.clinic_booking(uuid),
  public.clinic_cancel(uuid), public.clinic_board(text),
  public.clinic_hit(text,text), public.clinic_lead(jsonb) to anon, authenticated;

-- ============================================================
-- MAKE YOURSELF THE SELLER ADMIN (once)
-- 1) Authentication > Users > Add user: your email and a password, tick Auto Confirm
-- 2) Run, with your email:
--      insert into public.clinic_platform_admins
--      select id from auth.users where email = 'you@example.com';
-- After that, add clinics from the app's "My clinics" screen.
-- ============================================================
