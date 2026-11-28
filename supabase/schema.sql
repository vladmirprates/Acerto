-- Esquema do Acerto no Supabase (PostgreSQL).
-- Rodar uma vez no SQL Editor do projeto.
--
-- Protótipo: não há login. Cada casa é identificada por um UUID aleatório que vai no
-- link de convite e chega ao banco no cabeçalho "x-casa". As políticas de RLS só
-- liberam as linhas da casa desse cabeçalho, então quem não tem o link não lê nem
-- altera nada, e não há como listar as casas existentes.

create extension if not exists pgcrypto;

-- casa do cabeçalho x-casa; nulo se ausente ou fora do formato
create or replace function public.casa_atual() returns uuid
language sql stable
set search_path = ''
as $$
  select case
    when h ~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then h::uuid
  end
  from (select current_setting('request.headers', true)::json ->> 'x-casa' as h) as t
$$;

create table public.casas (
  id uuid primary key,
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  criada_em timestamptz not null default now()
);

create table public.moradores (
  id uuid primary key,
  casa_id uuid not null references public.casas (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  chave_pix uuid not null,
  criado_em timestamptz not null default now(),
  unique (casa_id, id)
);

create unique index moradores_nome_unico on public.moradores (casa_id, lower(nome));

create table public.despesas (
  id uuid primary key,
  casa_id uuid not null references public.casas (id) on delete cascade,
  descricao text not null check (char_length(btrim(descricao)) between 1 and 200),
  valor_centavos bigint not null check (valor_centavos > 0 and valor_centavos <= 10000000000),
  pago_por uuid not null,
  participantes uuid[] not null check (cardinality(participantes) between 1 and 50),
  data date not null check (data between date '2000-01-01' and date '2100-12-31'),
  categoria text not null check (categoria in ('aluguel', 'contas', 'mercado', 'limpeza', 'outros')),
  criado_em timestamptz not null default now(),
  -- quem pagou precisa ser morador da mesma casa
  foreign key (casa_id, pago_por) references public.moradores (casa_id, id)
);

create table public.pagamentos (
  id uuid primary key,
  casa_id uuid not null references public.casas (id) on delete cascade,
  de uuid not null,
  para uuid not null,
  valor_centavos bigint not null check (valor_centavos > 0 and valor_centavos <= 10000000000),
  data date not null check (data between date '2000-01-01' and date '2100-12-31'),
  criado_em timestamptz not null default now(),
  check (de <> para),
  foreign key (casa_id, de) references public.moradores (casa_id, id),
  foreign key (casa_id, para) references public.moradores (casa_id, id)
);

create index on public.moradores (casa_id);
create index on public.despesas (casa_id);
create index on public.pagamentos (casa_id);

-- Array não aceita chave estrangeira: confere os participantes e o limite por casa.
create or replace function public.validar_despesa() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from unnest(new.participantes) as p
    where not exists (select 1 from public.moradores m where m.id = p and m.casa_id = new.casa_id)
  ) then
    raise exception 'participante não pertence a esta casa';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.despesas where casa_id = new.casa_id) >= 2000 then
    raise exception 'limite de despesas da casa atingido';
  end if;
  return new;
end;
$$;

create trigger validar_despesa before insert or update on public.despesas
for each row execute function public.validar_despesa();

-- Morador que ainda aparece como participante não pode ser apagado.
create or replace function public.proteger_morador() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.despesas d where d.casa_id = old.casa_id and old.id = any (d.participantes)) then
    raise exception 'morador ainda participa de despesas';
  end if;
  return old;
end;
$$;

create trigger proteger_morador before delete on public.moradores
for each row execute function public.proteger_morador();

create or replace function public.limitar_por_casa() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  total int;
  limite int := case tg_table_name when 'moradores' then 30 else 5000 end;
begin
  execute format('select count(*) from public.%I where casa_id = $1', tg_table_name) into total using new.casa_id;
  if total >= limite then
    raise exception 'limite de registros da casa atingido';
  end if;
  return new;
end;
$$;

-- Sem login não há como impedir que alguém crie casas, mas dá para frear o volume.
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

create trigger limitar_novas_casas before insert on public.casas
for each row execute function public.limitar_novas_casas();

create trigger limitar_moradores before insert on public.moradores
for each row execute function public.limitar_por_casa();
create trigger limitar_pagamentos before insert on public.pagamentos
for each row execute function public.limitar_por_casa();

-- ---------- Row Level Security ----------

alter table public.casas enable row level security;
alter table public.moradores enable row level security;
alter table public.despesas enable row level security;
alter table public.pagamentos enable row level security;

-- casa: só ler e criar a do próprio link; não há edição nem exclusão pela API
create policy casa_ler on public.casas for select to anon using (id = public.casa_atual());
create policy casa_criar on public.casas for insert to anon with check (id = public.casa_atual());

create policy moradores_casa on public.moradores for all to anon
  using (casa_id = public.casa_atual()) with check (casa_id = public.casa_atual());
create policy despesas_casa on public.despesas for all to anon
  using (casa_id = public.casa_atual()) with check (casa_id = public.casa_atual());
create policy pagamentos_casa on public.pagamentos for all to anon
  using (casa_id = public.casa_atual()) with check (casa_id = public.casa_atual());

-- Permissões explícitas: o papel anon (chave pública) recebe só o necessário,
-- e o RLS acima restringe cada operação à casa do link.
revoke all on public.casas, public.moradores, public.despesas, public.pagamentos from anon, authenticated;
grant select, insert on public.casas to anon;
grant select, insert, update, delete on public.moradores, public.despesas, public.pagamentos to anon;

-- funções de gatilho não devem ser chamadas pela API
revoke execute on function public.validar_despesa(), public.proteger_morador(),
  public.limitar_por_casa(), public.limitar_novas_casas() from public, anon, authenticated;
