-- supabase/migrations/20260620_admin_auth_redesign.sql
-- Redesign de auth do admin: status do admin + troca de senha obrigatoria.

alter table public.admins
  add column if not exists ativo boolean not null default true;

alter table public.admins
  add column if not exists senha_provisoria boolean not null default false;

-- check_is_admin passa a exigir admin ativo
create or replace function public.check_is_admin(user_id uuid)
  returns boolean
  language sql
  stable
  security definer
  set search_path to 'public'
as $$
  select exists (
    select 1 from public.admins where id = user_id and ativo = true
  );
$$;

grant execute on function public.check_is_admin(uuid) to anon, authenticated, service_role;

-- Permite o proprio admin marcar que ja trocou a senha provisoria
create or replace function public.marcar_senha_trocada()
  returns void
  language sql
  security definer
  set search_path to 'public'
as $$
  update public.admins set senha_provisoria = false where id = auth.uid();
$$;

grant execute on function public.marcar_senha_trocada() to authenticated;
