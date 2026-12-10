-- Versiona a funcao check_is_admin, usada pelo middleware e pela tela de login
-- do painel admin (apps/admin) para autorizar acesso. A funcao ja existia no banco
-- mas nao estava em nenhuma migration (risco em `supabase db reset`).
--
-- SECURITY DEFINER: roda como owner para conseguir ler public.admins ignorando RLS.
-- STABLE: nao altera o banco; resultado estavel dentro da mesma transacao.

create or replace function public.check_is_admin(user_id uuid)
  returns boolean
  language sql
  stable
  security definer
  set search_path to 'public'
as $$
  select exists (
    select 1 from public.admins where id = user_id
  );
$$;

grant execute on function public.check_is_admin(uuid) to anon, authenticated, service_role;
