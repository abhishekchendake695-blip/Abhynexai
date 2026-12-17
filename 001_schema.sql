-- Abhynex: core schema. Run in the Supabase SQL editor (or `supabase db push`).
create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, email text unique, phone text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'client' check (role in ('client','admin')),
  created_at timestamptz not null default now()
);
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null, email text not null unique check (email = lower(email)),
  phone text, country text, company text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, name text not null, summary text not null,
  description text not null default '', icon text not null default 'Globe',
  starting_price numeric(12,2) not null default 0 check (starting_price >= 0),
  features jsonb not null default '[]', is_active boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, title text not null, category text not null,
  summary text not null, description text not null default '', tech text[] not null default '{}',
  year int, live_url text, github_url text, cover_url text, is_published boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.project_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid references public.clients(id) on delete set null,
  full_name text not null, email text not null check (email = lower(email)), phone text not null,
  country text not null, company text,
  category text not null check (category in ('Website','AI / ML','Android application','Business software','Education software','Other')),
  title text not null, description text not null, features text, technologies text, reference_url text,
  budget text not null, deadline date, priority text not null default 'normal' check (priority in ('low','normal','high')),
  status text not null default 'new' check (status in ('new','reviewing','accepted','rejected','converted')),
  internal_notes text, fingerprint text not null unique, consent_at timestamptz not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.inquiry_attachments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.project_inquiries(id) on delete cascade,
  storage_path text not null, file_name text not null, mime_type text,
  size_bytes int not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now()
);
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  inquiry_id uuid references public.project_inquiries(id) on delete set null,
  client_id uuid not null references public.clients(id) on delete restrict,
  title text not null, description text,
  status text not null default 'planning' check (status in ('planning','in_progress','review','completed','on_hold')),
  progress int not null default 0 check (progress between 0 and 100),
  deadline date, started_at timestamptz, completed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null, due_date date, amount numeric(12,2) check (amount >= 0),
  status text not null default 'pending' check (status in ('pending','in_progress','done')),
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create table public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  body text not null, created_at timestamptz not null default now()
);
create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  storage_path text not null, file_name text not null, size_bytes int,
  uploaded_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  subject text not null, created_at timestamptz not null default now(),
  unique nulls not distinct (client_id, project_id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  read_at timestamptz, created_at timestamptz not null default now()
);
create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid not null references public.clients(id) on delete restrict,
  project_id uuid references public.projects(id) on delete set null,
  inquiry_id uuid references public.project_inquiries(id) on delete set null,
  items jsonb not null default '[]', subtotal numeric(12,2) not null, tax numeric(12,2) not null default 0, total numeric(12,2) not null,
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected')),
  valid_until date, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  client_id uuid not null references public.clients(id) on delete restrict,
  project_id uuid references public.projects(id) on delete set null,
  quotation_id uuid references public.quotations(id) on delete set null,
  items jsonb not null default '[]', subtotal numeric(12,2) not null, tax numeric(12,2) not null default 0, total numeric(12,2) not null check (total > 0),
  status text not null default 'draft' check (status in ('draft','sent','paid','overdue','void')),
  due_date date, paid_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0), currency text not null default 'INR',
  provider text not null default 'razorpay' check (provider in ('razorpay','bank_transfer','cash','upi','other')),
  razorpay_order_id text unique, razorpay_payment_id text unique,
  status text not null default 'created' check (status in ('created','captured','failed','refunded')),
  note text, raw jsonb, created_at timestamptz not null default now()
);
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null, role text, body text not null, rating int check (rating between 1 and 5),
  is_published boolean not null default false, created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null, title text not null, body text, read_at timestamptz, created_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null, entity text not null, entity_id uuid, meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Indexes on foreign keys and common filters
create index on public.project_inquiries (client_id); create index on public.project_inquiries (status, created_at desc);
create index on public.inquiry_attachments (inquiry_id);
create index on public.projects (client_id); create index on public.projects (status);
create index on public.project_milestones (project_id); create index on public.project_updates (project_id);
create index on public.project_files (project_id); create index on public.conversations (client_id);
create index on public.messages (conversation_id, created_at);
create index on public.quotations (client_id); create index on public.invoices (client_id); create index on public.invoices (status);
create index on public.payments (invoice_id); create index on public.notifications (user_id, created_at desc);
create index on public.audit_logs (entity, entity_id); create index on public.audit_logs (created_at desc);

do $$ declare t text; begin
  foreach t in array array['profiles','clients','services','portfolio_projects','project_inquiries','projects','quotations','invoices'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- New auth user => profile + client role + client record. Role is ALWAYS 'client' here; admins are promoted by SQL only.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email, phone)
    values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), lower(new.email), new.raw_user_meta_data->>'phone');
  insert into user_roles (user_id, role) values (new.id, 'client');
  insert into clients (user_id, full_name, email, phone)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)), lower(new.email), new.raw_user_meta_data->>'phone')
    on conflict (email) do update set user_id = coalesce(clients.user_id, excluded.user_id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
