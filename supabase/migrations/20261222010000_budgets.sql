-- =====================================================================
-- Orçamento do mês: quanto você ganha por mês (salário) + extras do mês
-- (bônus, 13º...). O Início mostra quanto já gastou e quanto ainda pode
-- gastar, independente do dia em que o dinheiro caiu na conta.
-- =====================================================================

-- Salário mensal: vale a partir de start_month até ser trocado por outro.
create table if not exists public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  start_month  date not null check (extract(day from start_month) = 1),
  amount       numeric(12, 2) not null check (amount >= 0),
  created_at   timestamptz not null default now(),
  unique (user_id, start_month)
);

-- Extras que valem só para um mês (ex.: bônus de dezembro).
create table if not exists public.budget_extras (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month        date not null check (extract(day from month) = 1),
  description  text not null,
  amount       numeric(12, 2) not null check (amount > 0),
  created_at   timestamptz not null default now()
);

create index if not exists budget_extras_user_month_idx on public.budget_extras (user_id, month);

alter table public.budgets       enable row level security;
alter table public.budget_extras enable row level security;

do $$
declare t text;
begin
  foreach t in array array['budgets', 'budget_extras'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;
