create type public.app_role as enum ('admin','user');
create type public.verification_status as enum ('verified','partially_verified','conflicting','pending_review','manual_entry_required');
create type public.calendar_type as enum ('jalali','gregorian');
create type public.origin_type as enum ('iranian','assembled','imported');
create type public.listing_status as enum ('pending','active','rejected');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  city text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Insert own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "Update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  perform pg_advisory_xact_lock(4242);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.brands (
  id text primary key,
  name_fa text not null,
  name_en text not null,
  country text,
  brand_group text not null default 'international',
  parent_group text,
  logo_url text,
  description text,
  needs_review boolean not null default false,
  sort_order int not null default 100
);
grant select on public.brands to anon, authenticated;
grant all on public.brands to service_role;
alter table public.brands enable row level security;
create policy "Anyone reads brands" on public.brands for select to anon, authenticated using (true);

create table public.cars (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  brand_id text not null references public.brands(id),
  model_key text not null,
  model_fa text not null,
  model_en text not null,
  trim_name text not null default '',
  manufacturer text not null,
  owner_group text,
  origin public.origin_type not null,
  calendar public.calendar_type not null,
  production_year_from int,
  production_year_to int,
  model_year int,
  import_year int,
  in_production boolean,
  body_type text not null,
  fuel_type text not null,
  transmission text,
  gearbox text,
  drivetrain text,
  engine_code text,
  engine_family text,
  displacement_cc int,
  power_hp int,
  torque_nm int,
  aspiration text,
  consumption_l100 numeric(4,1),
  length_mm int,
  width_mm int,
  height_mm int,
  wheelbase_mm int,
  features text[] not null default '{}',
  summary text,
  images jsonb not null default '[]',
  source_name text,
  source_url text,
  verification_status public.verification_status not null default 'pending_review',
  confidence smallint not null default 0 check (confidence between 0 and 100),
  popularity int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cars_brand_idx on public.cars (brand_id);
create index cars_model_idx on public.cars (model_key);
create index cars_engine_idx on public.cars (engine_code);
grant select on public.cars to anon, authenticated;
grant all on public.cars to service_role;
alter table public.cars enable row level security;
create policy "Anyone reads cars" on public.cars for select to anon, authenticated using (true);

create table public.car_prices (
  id bigint generated always as identity primary key,
  car_id uuid not null references public.cars(id) on delete cascade,
  market_price bigint check (market_price is null or market_price > 0),
  factory_price bigint check (factory_price is null or factory_price > 0),
  currency text not null default 'IRT',
  model_year int,
  observed_at timestamptz not null,
  has_time boolean not null default false,
  source_name text not null,
  source_url text,
  created_at timestamptz not null default now(),
  check (market_price is not null or factory_price is not null),
  unique (car_id, observed_at, source_name)
);
create index car_prices_car_idx on public.car_prices (car_id, observed_at desc);
grant select on public.car_prices to anon, authenticated;
grant all on public.car_prices to service_role;
alter table public.car_prices enable row level security;
create policy "Anyone reads prices" on public.car_prices for select to anon, authenticated using (true);

create table public.review_queue (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  note text not null,
  created_at timestamptz not null default now()
);
grant select on public.review_queue to anon, authenticated;
grant all on public.review_queue to service_role;
alter table public.review_queue enable row level security;
create policy "Anyone reads review queue" on public.review_queue for select to anon, authenticated using (true);

create table public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version int not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  check (pg_column_size(data) < 200000)
);
grant select, insert, update, delete on public.user_data to authenticated;
grant all on public.user_data to service_role;
alter table public.user_data enable row level security;
create policy "Own data" on public.user_data for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.purchase_requests (
  id uuid primary key,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  phone text not null,
  city text not null,
  note text,
  items jsonb not null,
  total_toman bigint not null,
  has_unpriced boolean not null default false,
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now()
);
create index purchase_requests_user_idx on public.purchase_requests (user_id, created_at desc);
grant select on public.purchase_requests to authenticated;
grant all on public.purchase_requests to service_role;
alter table public.purchase_requests enable row level security;
create policy "Own or admin requests" on public.purchase_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));

create table public.contact_messages (
  id uuid primary key,
  full_name text not null,
  contact text not null,
  message text not null,
  created_at timestamptz not null default now()
);
grant select on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "Admins read messages" on public.contact_messages for select to authenticated using ((select public.has_role((select auth.uid()),'admin')));

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  brand_id text not null references public.brands(id),
  model text not null check (char_length(model) between 1 and 80),
  year int not null,
  calendar public.calendar_type not null,
  price bigint not null check (price > 0),
  mileage int not null check (mileage >= 0),
  fuel_type text not null,
  transmission text not null,
  body_type text not null,
  condition text not null,
  color text not null default '',
  city text not null,
  description text not null check (char_length(description) between 20 and 3000),
  photos text[] not null default '{}' check (cardinality(photos) <= 10),
  status public.listing_status not null default 'pending',
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_owner_idx on public.listings (owner_id, created_at desc);
create index listings_status_idx on public.listings (status, created_at desc);
create index listings_brand_idx on public.listings (brand_id);
grant select, insert, update, delete on public.listings to authenticated;
grant all on public.listings to service_role;
alter table public.listings enable row level security;
create policy "Read own or admin listings" on public.listings for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "Create own listings" on public.listings for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'pending' and rejection_reason is null);
create policy "Update own listings" on public.listings for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()) and status = 'pending' and rejection_reason is null);
create policy "Delete own listings" on public.listings for delete to authenticated using (owner_id = (select auth.uid()));

create table public.listing_messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  full_name text not null,
  phone text not null,
  message text not null,
  created_at timestamptz not null default now()
);
create index listing_messages_listing_idx on public.listing_messages (listing_id, created_at desc);
grant select on public.listing_messages to authenticated;
grant all on public.listing_messages to service_role;
alter table public.listing_messages enable row level security;
create policy "Owners read messages" on public.listing_messages for select to authenticated
  using (listing_id in (select id from public.listings where owner_id = (select auth.uid())));

create policy "Upload own listing photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Read own listing photos" on storage.objects for select to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Delete own listing photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);