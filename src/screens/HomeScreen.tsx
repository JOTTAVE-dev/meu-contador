"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CalendarClock,
  ChevronRight,
  CreditCard,
  LogOut,
  PiggyBank,
  QrCode,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { useEditor } from "@/components/Editor";
import { useMonth } from "@/components/MonthProvider";
import { MovementRow, toMovements } from "@/components/Rows";
import { BarList, Empty, PageHeader, Section, Skeleton } from "@/components/ui";
import { CategoryIcon } from "@/lib/constants";
import { monthBudget } from "@/lib/budget";
import {
  useBills,
  useBudgetExtras,
  useBudgets,
  useCards,
  useIncomes,
  useInstallments,
  useInvestments,
  usePaidBills,
} from "@/lib/data";
import { currentMonth, money, monthEnd, todayISO } from "@/lib/format";
import { monthFlows, savedUntil } from "@/lib/investments";
import type { Installment } from "@/lib/types";

export function HomeScreen() {
  const { month } = useMonth();
  const { signOut, email } = useAuth();
  const { newTransaction, payBill, editBudget } = useEditor();

  const incomes = useIncomes(month);
  const installments = useInstallments(month);
  const bills = useBills();
  const paid = usePaidBills(month);
  const { data: cards } = useCards();
  const investments = useInvestments();
  const budgets = useBudgets();
  const extras = useBudgetExtras(month);

  // se as tabelas de orçamento ainda não existem, segue com o saldo de entradas − saídas
  const budgetLoaded = Boolean((budgets.data && extras.data) || budgets.error || extras.error);
  const budget = budgets.error || extras.error ? null : monthBudget(budgets.data, extras.data, month);
  const budgetMissing = budget === null;

  const loading = !incomes.data || !installments.data || !budgetLoaded;
  const totalIn = sum(incomes.data?.map((i) => i.amount));
  const totalOut = sum(installments.data?.map((i) => i.amount));
  // aplicar não é gasto, mas tira dinheiro da conta: mostra quanto sobrou de fato
  const invested = monthFlows(investments.data, month);
  const saved = savedUntil(investments.data, monthEnd(month));

  const paidIds = new Set(paid.data?.map((p) => p.bill_id));
  const pendingBills = (bills.data ?? []).filter((b) => b.active && !paidIds.has(b.id));
  const pendingTotal = sum(pendingBills.map((b) => b.amount));

  const byCategory = groupSum(installments.data ?? [], (i) => i.expense.category);
  const methodTotal = (...methods: string[]) =>
    sum(installments.data?.filter((i) => methods.includes(i.method)).map((i) => i.amount));
  const pixDebit = methodTotal("pix", "debito");
  const others = methodTotal("dinheiro", "boleto");
  const movements = toMovements(incomes.data, installments.data);
  const isCurrent = month === currentMonth();
  const today = Number(todayISO().slice(8));

  return (
    <>
      <PageHeader
        title="Resumo"
        action={
          <button
            className="btn-icon"
            title={`Sair (${email})`}
            aria-label="Sair"
            onClick={() => confirm("Sair da conta?") && signOut()}
          >
            <LogOut className="size-5" />
          </button>
        }
      />

      <main className="mx-auto max-w-2xl space-y-6 px-4 pt-4">
        {loading ? (
          <Skeleton className="h-52" />
        ) : (
          <HeroCard
            budget={budget}
            budgetMissing={budgetMissing}
            month={month}
            totalIn={totalIn}
            totalOut={totalOut}
            pendingTotal={pendingTotal}
            investedNet={invested.net}
            onEditBudget={() => editBudget(month)}
          />
        )}

        {loading ? (
          <Skeleton className="h-64" />
        ) : (
          <Section title="Gastos do mês">
            <div className="grid grid-cols-2 gap-3">
              <div className="card col-span-2 flex items-center gap-4 p-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                  <Wallet className="size-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted">Total gasto</p>
                  <p className="text-2xl font-semibold tracking-tight">{money(totalOut)}</p>
                  <p className="text-xs text-muted">
                    {installments.data!.length} {installments.data!.length === 1 ? "lançamento" : "lançamentos"}
                  </p>
                </div>
              </div>

              <SpendCard
                icon={<QrCode className="size-4" />}
                label="Débito + Pix"
                value={pixDebit}
                note="Sai direto da conta"
              />

              {cards?.map((c) => (
                <SpendCard
                  key={c.id}
                  color={c.color}
                  icon={<CreditCard className="size-4" />}
                  label={c.name}
                  value={sum(installments.data!.filter((i) => i.card_id === c.id).map((i) => i.amount))}
                  note={`Fatura · vence dia ${c.due_day}`}
                />
              ))}

              {others > 0 && (
                <SpendCard
                  icon={<Banknote className="size-4" />}
                  label="Dinheiro e boleto"
                  value={others}
                />
              )}
            </div>
            {cards?.length === 0 && (
              <p className="px-1 text-xs text-muted">
                Cadastre seus cartões em <Link href="/cartoes" className="text-brand">Cartões</Link> para ver o gasto de cada um aqui.
              </p>
            )}
          </Section>
        )}

        {investments.data && (
          <Link href="/investimentos" className="card flex items-center gap-4 p-4 transition hover:bg-surface-2">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <PiggyBank className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted">Investimentos · total guardado</span>
              <span className="block text-xl font-semibold tracking-tight">{money(saved)}</span>
              <span className="block truncate text-xs text-muted">
                {investments.data.length === 0
                  ? "Registre o que você guarda"
                  : `No mês: aplicou ${money(invested.applied)} · resgatou ${money(invested.redeemed)}`}
              </span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted" />
          </Link>
        )}

        {!loading && movements.length === 0 && pendingBills.length === 0 && (
          <Empty
            icon={<Sparkles className="size-6" />}
            text="Nada lançado neste mês ainda. Comece pelo seu salário e pelos gastos do dia a dia."
            action={
              <button className="btn-primary" onClick={newTransaction}>
                Adicionar lançamento
              </button>
            }
          />
        )}

        {pendingBills.length > 0 && (
          <Section
            title="Contas a pagar"
            action={
              <Link href="/contas" className="text-sm text-brand">
                Ver todas
              </Link>
            }
          >
            <div className="card divide-y divide-line overflow-hidden">
              {pendingBills.slice(0, 4).map((b) => {
                const late = isCurrent && b.due_day < today;
                return (
                  <div key={b.id} className="flex items-center gap-3 px-4 py-3">
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                        late ? "bg-neg/12 text-neg" : "bg-surface-2 text-muted"
                      }`}
                    >
                      <CalendarClock className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{b.name}</span>
                      <span className={`block text-xs ${late ? "text-neg" : "text-muted"}`}>
                        {late ? "Atrasada · " : ""}vence dia {b.due_day} · {money(b.amount)}
                      </span>
                    </span>
                    <button className="chip" onClick={() => payBill(b, month)}>
                      Pagar
                    </button>
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {byCategory.length > 0 && (
          <Section title="Gastos por categoria">
            <div className="card p-4">
              <BarList
                items={byCategory.map(([cat, value]) => ({
                  key: cat,
                  label: cat,
                  value,
                  icon: <CategoryIcon category={cat} className="size-4" />,
                }))}
              />
            </div>
          </Section>
        )}

        {movements.length > 0 && (
          <Section
            title="Últimos lançamentos"
            action={
              <Link href="/lancamentos" className="text-sm text-brand">
                Ver extrato
              </Link>
            }
          >
            <div className="card divide-y divide-line overflow-hidden">
              {movements.slice(0, 6).map((m) => (
                <MovementRow key={m.kind === "income" ? m.income.id : m.item.id} m={m} cards={cards} />
              ))}
            </div>
          </Section>
        )}
      </main>
    </>
  );
}

function HeroCard({
  budget,
  budgetMissing,
  month,
  totalIn,
  totalOut,
  pendingTotal,
  investedNet,
  onEditBudget,
}: {
  budget: { base: number; extras: number; total: number } | null;
  budgetMissing: boolean;
  month: string;
  totalIn: number;
  totalOut: number;
  pendingTotal: number;
  investedNet: number;
  onEditBudget: () => void;
}) {
  const shell =
    "relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-[#4c1d95] p-5 text-white shadow-xl shadow-brand/20";
  const glow = <div className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-white/10 blur-2xl" />;

  // Sem orçamento: mostra entradas − saídas e convida a definir o orçamento
  if (!budget) {
    const balance = totalIn - totalOut;
    return (
      <div className={shell}>
        {glow}
        <p className="text-sm text-white/75">Saldo do mês</p>
        <p className="mt-1 text-5xl font-semibold tracking-tight">{money(balance)}</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/12 p-3 backdrop-blur">
            <p className="flex items-center gap-1.5 text-xs text-white/75">
              <ArrowDownLeft className="size-3.5" /> Entradas
            </p>
            <p className="mt-0.5 text-lg font-semibold">{money(totalIn)}</p>
          </div>
          <div className="rounded-2xl bg-white/12 p-3 backdrop-blur">
            <p className="flex items-center gap-1.5 text-xs text-white/75">
              <ArrowUpRight className="size-3.5" /> Saídas
            </p>
            <p className="mt-0.5 text-lg font-semibold">{money(totalOut)}</p>
          </div>
        </div>

        {investedNet !== 0 && (
          <p className="mt-4 text-sm text-white/80">
            {investedNet > 0 ? "Foi para investimentos" : "Veio de investimentos"}: {money(Math.abs(investedNet))} ·
            ficou na conta <b className="text-white">{money(balance - investedNet)}</b>
          </p>
        )}

        {budgetMissing && (
          <button
            onClick={onEditBudget}
            className="mt-4 w-full rounded-2xl bg-white/15 px-4 py-3 text-left text-sm font-medium transition hover:bg-white/20"
          >
            Diga quanto você ganha por mês para ver quanto ainda pode gastar →
          </button>
        )}
      </div>
    );
  }

  const current = currentMonth();
  const remaining = budget.total - totalOut;
  const over = remaining < 0;
  const pct = budget.total > 0 ? Math.round((totalOut / budget.total) * 100) : 100;
  const title = over
    ? "Passou do orçamento"
    : month < current
      ? "Sobrou do orçamento"
      : "Ainda pode gastar";

  // dias que faltam no mês, contando hoje
  const today = Number(todayISO().slice(8));
  const daysLeft = month === current ? Number(monthEnd(month).slice(8)) - today + 1 : 0;
  const afterBills = remaining - pendingTotal;

  return (
    <div className={shell}>
      {glow}
      <div className="relative flex items-center justify-between gap-3">
        <p className="text-sm text-white/75">{title}</p>
        <button
          onClick={onEditBudget}
          className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium transition hover:bg-white/25"
        >
          Editar orçamento
        </button>
      </div>
      <p className="mt-1 text-5xl font-semibold tracking-tight">{money(Math.abs(remaining))}</p>

      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Quanto do orçamento já foi gasto">
        <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <p className="mt-2 text-sm text-white/85">
        Gastou <b className="text-white">{money(totalOut)}</b> de {money(budget.total)} ({pct}%)
      </p>
      {budget.extras > 0 && (
        <p className="text-xs text-white/70">
          Salário {money(budget.base)} + extras {money(budget.extras)}
        </p>
      )}

      {!over && daysLeft > 0 && (
        <p className="mt-3 text-sm text-white/85">
          Dá <b className="text-white">{money(remaining / daysLeft)}</b> por dia até o fim do mês ({daysLeft}{" "}
          {daysLeft === 1 ? "dia" : "dias"})
        </p>
      )}

      {pendingTotal > 0 && (
        <p className="mt-3 text-sm text-white/85">
          Ainda faltam {money(pendingTotal)} em contas fixas · depois delas{" "}
          {afterBills >= 0 ? "sobram" : "faltam"} <b className="text-white">{money(Math.abs(afterBills))}</b>
        </p>
      )}
    </div>
  );
}

function SpendCard({
  icon,
  label,
  value,
  note,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  note?: string;
  color?: string;
}) {
  return (
    <div className="card relative overflow-hidden p-4">
      {color && <span className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />}
      <p className="flex items-center gap-1.5 text-xs text-muted">
        {icon}
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-1 text-lg font-semibold">{money(value)}</p>
      {note && <p className="truncate text-[11px] text-muted">{note}</p>}
    </div>
  );
}

function sum(values: number[] = []) {
  return values.reduce((s, v) => s + Number(v), 0);
}

function groupSum(list: Installment[], key: (i: Installment) => string): [string, number][] {
  const map = new Map<string, number>();
  for (const item of list) {
    const k = key(item);
    map.set(k, (map.get(k) ?? 0) + Number(item.amount));
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}
