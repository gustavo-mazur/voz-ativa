-- supabase/migrations/20260621_admins_rls_select_only.sql
-- Fix: policy anterior (FOR ALL) permitia auto-escalonamento de admins inativos.
-- O único acesso client-side de admins é SELECT da própria linha; escritas usam service_role ou SECURITY DEFINER.

drop policy if exists "admin_self_access" on public.admins;

create policy "admin_self_select" on public.admins
  for select to authenticated
  using (id = (select auth.uid()));
