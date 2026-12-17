-- Row Level Security. The Express API uses the service-role key (bypasses RLS) and enforces its own checks;
-- these policies protect any direct access made with the public anon key.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role = 'admin') $$;
create or replace function public.my_client_id() returns uuid language sql stable security definer set search_path = public as $$
  select id from clients where user_id = auth.uid() limit 1 $$;

do $$ declare t text; begin
  foreach t in array array['profiles','user_roles','clients','services','portfolio_projects','project_inquiries','inquiry_attachments','projects',
    'project_milestones','project_updates','project_files','conversations','messages','quotations','invoices','payments','testimonials','notifications','audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admins full access" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Public website content
create policy "public read services" on public.services for select to anon, authenticated using (is_active);
create policy "public read portfolio" on public.portfolio_projects for select to anon, authenticated using (is_published);
create policy "public read testimonials" on public.testimonials for select to anon, authenticated using (is_published);

-- Own records only
create policy "own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "own role" on public.user_roles for select to authenticated using (user_id = auth.uid());
create policy "own client" on public.clients for select to authenticated using (user_id = auth.uid());
create policy "own client update" on public.clients for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.clients from authenticated, anon; grant update (full_name, phone, country, company) on public.clients to authenticated;
revoke update on public.profiles from authenticated, anon; grant update (full_name, phone) on public.profiles to authenticated;

create policy "own inquiries" on public.project_inquiries for select to authenticated using (client_id = public.my_client_id());
create policy "own inquiry files" on public.inquiry_attachments for select to authenticated
  using (inquiry_id in (select id from public.project_inquiries where client_id = public.my_client_id()));
create policy "own projects" on public.projects for select to authenticated using (client_id = public.my_client_id());
create policy "own milestones" on public.project_milestones for select to authenticated using (project_id in (select id from public.projects where client_id = public.my_client_id()));
create policy "own updates" on public.project_updates for select to authenticated using (project_id in (select id from public.projects where client_id = public.my_client_id()));
create policy "own files" on public.project_files for select to authenticated using (project_id in (select id from public.projects where client_id = public.my_client_id()));
create policy "own conversations" on public.conversations for select to authenticated using (client_id = public.my_client_id());
create policy "own messages" on public.messages for select to authenticated using (conversation_id in (select id from public.conversations where client_id = public.my_client_id()));
create policy "send own messages" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and conversation_id in (select id from public.conversations where client_id = public.my_client_id()));
create policy "own quotations" on public.quotations for select to authenticated using (client_id = public.my_client_id() and status <> 'draft');
create policy "own invoices" on public.invoices for select to authenticated using (client_id = public.my_client_id() and status <> 'draft');
create policy "own payments" on public.payments for select to authenticated using (invoice_id in (select id from public.invoices where client_id = public.my_client_id()));
create policy "own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "mark notifications read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.notifications from authenticated, anon; grant update (read_at) on public.notifications to authenticated;

-- Private storage buckets: no storage policies => only the service role (API) can read/write; clients get short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit) values
  ('inquiry-attachments','inquiry-attachments', false, 10485760),
  ('project-files','project-files', false, 52428800)
on conflict (id) do nothing;
