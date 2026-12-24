-- HASHE schema. Run first, then policies.sql (Supabase SQL Editor).
create type user_role as enum ('admin','leader','seller');
create type order_status as enum ('Pending','Processing','Dispatched','Successfully Delivered','Returned','Cancelled');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role user_role not null default 'seller',
  leader_id uuid references profiles(id),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  check (leader_id is distinct from id)
);
create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  leader_id uuid not null unique references profiles(id),
  created_at timestamptz not null default now()
);
create table company_settings (
  user_id uuid primary key references profiles(id) on delete cascade,
  company_name text not null default '',
  contact_number text not null default '',
  address text not null default '',
  email text not null default '',
  logo_path text,
  updated_at timestamptz not null default now()
);
create table products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  image_path text,
  selling_price numeric(12,2) not null check (selling_price >= 0),
  low_stock_at int not null default 5 check (low_stock_at >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table product_costs ( -- purchase prices, admin only
  product_id uuid primary key references products(id) on delete cascade,
  purchase_price numeric(12,2) not null check (purchase_price >= 0)
);
create table stock ( -- owner_id null = central stock
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  owner_id uuid references profiles(id),
  quantity int not null default 0 check (quantity >= 0),
  unique nulls not distinct (product_id, owner_id)
);
create table stock_movements (
  id bigint generated always as identity primary key,
  product_id uuid not null references products(id),
  from_owner uuid references profiles(id),
  to_owner uuid references profiles(id),
  quantity int not null check (quantity > 0),
  kind text not null check (kind in ('in','out','assign','transfer','return','sale')),
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);
create table customers (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references profiles(id),
  name text not null,
  address text not null,
  phone text not null,
  created_at timestamptz not null default now()
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity unique,
  seller_id uuid not null references profiles(id),
  customer_id uuid not null references customers(id),
  tracking_no text not null unique check (length(trim(tracking_no)) > 0),
  status order_status not null default 'Pending',
  order_date date not null default current_date,
  created_at timestamptz not null default now()
);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity int not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);
create table order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null,
  changed_by uuid references profiles(id),
  changed_at timestamptz not null default now()
);
create index on profiles(leader_id);
create index on orders(seller_id, order_date);
create index on order_items(order_id);
create index on stock_movements(product_id, created_at);

-- New logins start as inactive sellers. Role is never taken from signup data.
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, email) values (new.id, new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function log_order_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into order_status_history(order_id, status, changed_by) values (new.id, new.status, auth.uid());
  end if;
  return new;
end $$;
create trigger order_status_log after insert or update on orders for each row execute function log_order_status();
