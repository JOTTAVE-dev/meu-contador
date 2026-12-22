"use client";

import { ArrowDownToLine, ArrowUpFromLine, PiggyBank, Plus } from "lucide-react";
import { useEditor } from "@/components/Editor";
import { useMonth } from "@/components/MonthProvider";
import { BarList, Empty, PageHeader, Section, Skeleton } from "@/components/ui";
import { useInvestments } from "@/lib/data";
import { dateShort, money, monthEnd, monthLabel } from "@/lib/format";
import { monthFlows, savedByAsset, savedUntil } from "@/lib/investments";

export function InvestimentosScreen() {
  const { month } = useMonth();
  const { editInvestment } = useEditor();
  const { data } = useInvestments();

  const header = (
    <PageHeader
      title="Investimentos"
      action={
        <button className="btn-icon" onClick={() => editInvestment()} aria-label="Nova movimentação">
          <Plus className="size-5" />
        </button>
      }
    />
  );

  if (!data) {
    return (
      <>
        {header}
        <main className="mx-auto max-w-2xl px-4 pt-4">
          <Skeleton className="h-72" />
        </main>
      </>
    );
  }

  const end = monthEnd(month);
  const saved = savedUntil(data, end);
  const flows = monthFlows(data, month);
  const byAsset = savedByAsset(data, end);

  return (
    <>
      {header}
      <main className="mx-auto max-w-2xl space-y-6 px-4 pt-4">
        {data.length === 0 ? (
          <Empty
            icon={<PiggyBank className="size-6" />}
            text="Registre o que você guarda (CDB, poupança, Tesouro...) e o que resgata. Isso não conta como gasto: o dinheiro continua seu."
            action={
              <button className="btn-primary" onClick={() => editInvestment()}>
                Adicionar aplicação
              </button>
            }
          />
        ) : (
          <>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-[#4c1d95] p-5 text-white shadow-xl shadow-brand/20">
              <div className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-white/10 blur-2xl" />
              <p className="text-sm text-white/75">Total guardado</p>
              <p className="mt-1 text-5xl font-semibold tracking-tight">{money(saved)}</p>
              <p className="mt-2 text-xs text-white/70">
                Aplicações − resgates até o fim de <span className="capitalize">{monthLabel(month)}</span>, sem
                contar rendimentos
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="card p-4">
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <ArrowDownToLine className="size-3.5" /> Aplicado no mês
                </p>
                <p className="mt-1 text-xl font-semibold">{money(flows.applied)}</p>
              </div>
              <div className="card p-4">
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <ArrowUpFromLine className="size-3.5" /> Resgatado no mês
                </p>
                <p className="mt-1 text-xl font-semibold">{money(flows.redeemed)}</p>
              </div>
            </div>

            {byAsset.length > 1 && (
              <Section title="Onde está">
                <div className="card p-4">
                  <BarList items={byAsset.map(([asset, value]) => ({ key: asset, label: asset, value }))} />
                </div>
              </Section>
            )}

            <Section title="Movimentações do mês">
              {flows.items.length === 0 ? (
                <p className="card px-4 py-6 text-center text-sm text-muted">Nenhuma aplicação ou resgate neste mês.</p>
              ) : (
                <div className="card divide-y divide-line overflow-hidden">
                  {flows.items.map((i) => {
                    const applied = i.kind === "aplicacao";
                    return (
                      <button
                        key={i.id}
                        onClick={() => editInvestment(i)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-surface-2 active:bg-surface-2"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                          {applied ? <ArrowDownToLine className="size-5" /> : <ArrowUpFromLine className="size-5" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{i.asset}</span>
                          <span className="block truncate text-xs text-muted">
                            {applied ? "Aplicação" : "Resgate"} · {dateShort(i.date)}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold tabular-nums">
                          {applied ? "+" : "−"}
                          {money(i.amount)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="px-1 text-xs text-muted">
                Aplicações e resgates ficam fora do saldo de entradas e saídas, mas aparecem no Resumo para mostrar
                quanto sobrou na conta.
              </p>
            </Section>
          </>
        )}
      </main>
    </>
  );
}
