-- =====================================================================
-- Investimentos: aplicações e resgates (ex.: CDB, poupança, Tesouro).
-- Ficam fora de entradas/saídas: aplicar não é gastar, o dinheiro só
-- muda de lugar. O saldo guardado é aplicações − resgates (sem rendimentos).
-- =====================================================================

create table if not exists public.investments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('aplicacao', 'resgate')),
  asset       text not null,                   -- onde está: "CDB Porquinho Inter"
  amount      numeric(12, 2) not null check (amount > 0),
  date        date not null default current_date,
  created_at  timestamptz not null default now()
);

create index if not exists investments_user_date_idx on public.investments (user_id, date);

alter table public.investments enable row level security;

drop policy if exists "own rows" on public.investments;
create policy "own rows" on public.investments for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
