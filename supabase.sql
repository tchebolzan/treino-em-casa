-- Rode uma vez no Supabase: SQL Editor → New query → cole tudo → Run.

-- Quem pode usar o app (e-mails da família, em minúsculas)
create table if not exists public.membros (
  email text primary key
);

-- Todos os dados do app: perfis (col = 'pessoas') e treinos (col = 'sessoes')
create table if not exists public.registros (
  col text not null check (col in ('pessoas','sessoes')),
  id text not null,
  data jsonb not null,
  atualizado timestamptz not null default now(),
  primary key (col, id)
);

alter table public.membros enable row level security;
alter table public.registros enable row level security;

-- Verifica se o e-mail de quem está logado está na lista da família
create or replace function public.eh_membro() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros where email = lower(auth.jwt() ->> 'email'));
$$;

drop policy if exists "familia le" on public.registros;
drop policy if exists "familia grava" on public.registros;
create policy "familia le" on public.registros for select to authenticated using (public.eh_membro());
create policy "familia grava" on public.registros for all to authenticated using (public.eh_membro()) with check (public.eh_membro());

-- Permissões de acesso pela API (projetos novos do Supabase não liberam sozinhos)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.registros to authenticated;
grant execute on function public.eh_membro() to authenticated;

-- Troque pelos e-mails da casa e rode de novo esta parte quando quiser incluir alguém
insert into public.membros (email) values
  ('seu-email@exemplo.com')
on conflict do nothing;
