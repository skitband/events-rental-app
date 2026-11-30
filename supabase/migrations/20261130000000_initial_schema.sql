-- Events & Rentals: initial schema
-- Admin-only app. Every table is restricted to authenticated users via RLS;
-- public sign-ups must be disabled in Supabase Auth settings.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.booking_status as enum (
  'quotation',
  'confirmed',
  'delivered',
  'returned',
  'completed',
  'cancelled'
);

create type public.payment_type as enum (
  'down_payment',
  'balance',
  'damage_charge',
  'deposit',
  'deposit_refund'
);

create type public.payment_method as enum (
  'cash',
  'gcash',
  'bank_transfer',
  'other'
);

create type public.stock_adjustment_reason as enum (
  'purchase',      -- total +
  'lost',          -- total -
  'retired',       -- total -
  'damaged',       -- under repair +
  'repaired',      -- under repair -
  'correction'     -- total +/-
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Business settings (single row, used on printables)
-- ---------------------------------------------------------------------------
create table public.business_settings (
  id smallint primary key default 1 check (id = 1),
  business_name text not null default 'My Rental Business',
  address text,
  phone text,
  email text,
  logo_path text,
  quotation_terms text,
  invoice_notes text,
  updated_at timestamptz not null default now()
);

create trigger business_settings_updated_at
before update on public.business_settings
for each row execute function public.set_updated_at();

insert into public.business_settings (id) values (1);

-- ---------------------------------------------------------------------------
-- Inventory
-- ---------------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  description text,
  daily_rate numeric(12, 2) not null default 0 check (daily_rate >= 0),
  total_quantity integer not null default 0 check (total_quantity >= 0),
  under_repair_quantity integer not null default 0 check (under_repair_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint items_repair_within_total check (under_repair_quantity <= total_quantity)
);

create unique index items_name_unique on public.items (lower(name));

create trigger items_updated_at
before update on public.items
for each row execute function public.set_updated_at();

create table public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  reason public.stock_adjustment_reason not null,
  -- Signed change applied to the item; see adjust_stock()
  quantity integer not null check (quantity <> 0),
  booking_id uuid,
  notes text,
  created_at timestamptz not null default now()
);

create index stock_adjustments_item_idx on public.stock_adjustments (item_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customers_name_idx on public.customers (lower(name));

create trigger customers_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------
create sequence public.booking_number_seq;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_no text not null unique,
  customer_id uuid not null references public.customers (id) on delete restrict,
  status public.booking_status not null default 'quotation',
  event_date date not null,
  delivery_date date not null,
  delivery_time time,
  pickup_date date not null,
  pickup_time time,
  venue_address text,
  -- Inclusive day count (delivery..pickup) by default; admin may override.
  rental_days integer not null check (rental_days >= 1),
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  security_deposit numeric(12, 2) not null default 0 check (security_deposit >= 0),
  notes text,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_pickup_after_delivery check (pickup_date >= delivery_date),
  constraint bookings_event_within_rental check (event_date between delivery_date and pickup_date)
);

create index bookings_dates_idx on public.bookings (delivery_date, pickup_date);
create index bookings_status_idx on public.bookings (status);
create index bookings_customer_idx on public.bookings (customer_id);

alter table public.stock_adjustments
  add constraint stock_adjustments_booking_fk
  foreign key (booking_id) references public.bookings (id) on delete set null;

-- BK-2026-0001 style numbers
create or replace function public.set_booking_no()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.booking_no is null or new.booking_no = '' then
    new.booking_no := 'BK-' || to_char(now() at time zone 'Asia/Manila', 'YYYY') || '-'
      || lpad(nextval('public.booking_number_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create trigger bookings_set_booking_no
before insert on public.bookings
for each row execute function public.set_booking_no();

create trigger bookings_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

create table public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete restrict,
  quantity integer not null check (quantity > 0),
  -- Rate captured at booking time so later price changes don't alter old bookings
  daily_rate numeric(12, 2) not null check (daily_rate >= 0),
  created_at timestamptz not null default now(),
  constraint booking_items_unique unique (booking_id, item_id)
);

create index booking_items_item_idx on public.booking_items (item_id);

-- ---------------------------------------------------------------------------
-- Payments (manually recorded)
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  type public.payment_type not null,
  method public.payment_method not null default 'cash',
  amount numeric(12, 2) not null check (amount > 0),
  paid_on date not null default (now() at time zone 'Asia/Manila')::date,
  reference_no text,
  notes text,
  created_at timestamptz not null default now()
);

create index payments_booking_idx on public.payments (booking_id);
create index payments_paid_on_idx on public.payments (paid_on);

-- ---------------------------------------------------------------------------
-- Returns / inspection
-- ---------------------------------------------------------------------------
create table public.booking_returns (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete restrict,
  quantity_good integer not null default 0 check (quantity_good >= 0),
  quantity_damaged integer not null default 0 check (quantity_damaged >= 0),
  quantity_missing integer not null default 0 check (quantity_missing >= 0),
  charge_amount numeric(12, 2) not null default 0 check (charge_amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  constraint booking_returns_unique unique (booking_id, item_id)
);

-- ---------------------------------------------------------------------------
-- Availability
-- Stock is blocked only by confirmed / delivered / returned bookings across
-- their full delivery..pickup range. Quotations never hold stock, but their
-- demand is reported so the UI can warn about competing quotations.
-- Usage is measured per day and the peak day is used, so two bookings on
-- different days within the range don't add up.
-- ---------------------------------------------------------------------------
create or replace function public.get_item_availability(
  p_start date,
  p_end date,
  p_exclude_booking uuid default null
)
returns table (
  item_id uuid,
  name text,
  category text,
  daily_rate numeric,
  total_quantity integer,
  under_repair_quantity integer,
  reserved_quantity integer,
  available_quantity integer,
  quoted_quantity integer
)
language sql
stable
set search_path = ''
as $$
  with days as (
    select d::date as day
    from generate_series(p_start, greatest(p_start, p_end), interval '1 day') as d
  ),
  daily_usage as (
    select
      bi.item_id,
      dy.day,
      sum(bi.quantity) filter (where b.status in ('confirmed', 'delivered', 'returned')) as reserved,
      sum(bi.quantity) filter (where b.status = 'quotation') as quoted
    from days dy
    join public.bookings b
      on dy.day between b.delivery_date and b.pickup_date
    join public.booking_items bi
      on bi.booking_id = b.id
    where (p_exclude_booking is null or b.id <> p_exclude_booking)
      and b.status in ('quotation', 'confirmed', 'delivered', 'returned')
    group by bi.item_id, dy.day
  ),
  peak as (
    select
      du.item_id,
      coalesce(max(du.reserved), 0)::integer as reserved,
      coalesce(max(du.quoted), 0)::integer as quoted
    from daily_usage du
    group by du.item_id
  )
  select
    i.id,
    i.name,
    i.category,
    i.daily_rate,
    i.total_quantity,
    i.under_repair_quantity,
    coalesce(p.reserved, 0),
    greatest(i.total_quantity - i.under_repair_quantity - coalesce(p.reserved, 0), 0),
    coalesce(p.quoted, 0)
  from public.items i
  left join peak p on p.item_id = i.id
  where i.is_active
  order by i.category nulls last, i.name;
$$;

-- Confirms a quotation atomically: locks the involved items, re-checks stock,
-- and fails with a readable message if anything is short.
create or replace function public.confirm_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_shortages text;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.status <> 'quotation' then
    raise exception 'Only quotations can be confirmed (current status: %)', v_booking.status;
  end if;

  if not exists (select 1 from public.booking_items where booking_id = p_booking_id) then
    raise exception 'Booking has no items';
  end if;

  -- Serialize concurrent confirmations that touch the same items
  perform 1
  from public.items i
  join public.booking_items bi on bi.item_id = i.id
  where bi.booking_id = p_booking_id
  order by i.id
  for update of i;

  select string_agg(format('%s (item is inactive)', i.name), '; ')
    into v_shortages
  from public.booking_items bi
  join public.items i on i.id = bi.item_id
  where bi.booking_id = p_booking_id
    and not i.is_active;

  if v_shortages is not null then
    raise exception 'Cannot confirm: %', v_shortages;
  end if;

  select string_agg(
           format('%s (need %s, available %s)', a.name, bi.quantity, a.available_quantity),
           '; ' order by a.name
         )
    into v_shortages
  from public.booking_items bi
  join public.get_item_availability(v_booking.delivery_date, v_booking.pickup_date, p_booking_id) a
    on a.item_id = bi.item_id
  where bi.booking_id = p_booking_id
    and bi.quantity > a.available_quantity;

  if v_shortages is not null then
    raise exception 'Not enough stock: %', v_shortages;
  end if;

  update public.bookings
     set status = 'confirmed',
         confirmed_at = now()
   where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

-- Applies a stock change and records it in one transaction.
-- p_quantity is always positive except for 'correction', which may be +/-.
create or replace function public.adjust_stock(
  p_item_id uuid,
  p_reason public.stock_adjustment_reason,
  p_quantity integer,
  p_notes text default null,
  p_booking_id uuid default null
)
returns public.items
language plpgsql
set search_path = ''
as $$
declare
  v_item public.items;
  v_signed integer;
begin
  if p_quantity is null or p_quantity = 0 then
    raise exception 'Quantity must not be zero';
  end if;

  if p_reason <> 'correction' and p_quantity < 0 then
    raise exception 'Quantity must be positive for %', p_reason;
  end if;

  perform 1 from public.items where id = p_item_id for update;
  if not found then
    raise exception 'Item not found';
  end if;

  v_signed := case
    when p_reason in ('purchase', 'damaged', 'correction') then p_quantity
    else -p_quantity
  end;

  if p_reason in ('damaged', 'repaired') then
    update public.items
       set under_repair_quantity = under_repair_quantity + v_signed
     where id = p_item_id
    returning * into v_item;
  else
    update public.items
       set total_quantity = total_quantity + v_signed
     where id = p_item_id
    returning * into v_item;
  end if;

  insert into public.stock_adjustments (item_id, reason, quantity, booking_id, notes)
  values (p_item_id, p_reason, v_signed, p_booking_id, p_notes);

  return v_item;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security: only signed-in users (the admin) can access data
-- ---------------------------------------------------------------------------
alter table public.business_settings enable row level security;
alter table public.items enable row level security;
alter table public.stock_adjustments enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;
alter table public.payments enable row level security;
alter table public.booking_returns enable row level security;

create policy "admin full access" on public.business_settings
  for all to authenticated using (true) with check (true);
create policy "admin full access" on public.items
  for all to authenticated using (true) with check (true);
create policy "admin full access" on public.stock_adjustments
  for all to authenticated using (true) with check (true);
create policy "admin full access" on public.customers
  for all to authenticated using (true) with check (true);
create policy "admin full access" on public.bookings
  for all to authenticated using (true) with check (true);
create policy "admin full access" on public.booking_items
  for all to authenticated using (true) with check (true);
create policy "admin full access" on public.payments
  for all to authenticated using (true) with check (true);
create policy "admin full access" on public.booking_returns
  for all to authenticated using (true) with check (true);

-- Explicit grants (don't rely on project defaults for Data API exposure)
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: public bucket for the business logo (shown on printouts)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('branding', 'branding', true)
on conflict (id) do nothing;

create policy "admin manage branding" on storage.objects
  for all to authenticated
  using (bucket_id = 'branding')
  with check (bucket_id = 'branding');
