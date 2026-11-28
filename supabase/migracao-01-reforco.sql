-- Reforço de segurança para bancos criados com a primeira versão do schema.sql.
-- Quem rodar o schema.sql atual do zero não precisa deste arquivo.

alter function public.casa_atual() set search_path = '';
alter function public.validar_despesa() set search_path = '';
alter function public.proteger_morador() set search_path = '';
alter function public.limitar_por_casa() set search_path = '';

-- security definer: precisa contar todas as casas, e o RLS só mostraria a do link
create or replace function public.limitar_novas_casas() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.casas where criada_em > now() - interval '1 minute') >= 20 then
    raise exception 'muitas casas criadas agora; tente de novo em instantes';
  end if;
  return new;
end;
$$;

drop trigger if exists limitar_novas_casas on public.casas;
create trigger limitar_novas_casas before insert on public.casas
for each row execute function public.limitar_novas_casas();

revoke all on public.casas, public.moradores, public.despesas, public.pagamentos from anon, authenticated;
grant select, insert on public.casas to anon;
grant select, insert, update, delete on public.moradores, public.despesas, public.pagamentos to anon;

revoke execute on function public.validar_despesa(), public.proteger_morador(),
  public.limitar_por_casa(), public.limitar_novas_casas() from public, anon, authenticated;
