"use client";

import { Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { baseFor } from "@/lib/budget";
import { saveMonthBudget, useBudgetExtras, useBudgets } from "@/lib/data";
import { money, monthLabel } from "@/lib/format";
import type { BudgetExtra } from "@/lib/types";
import { MoneyInput } from "./ui";

/** Carrega os dados antes de montar o formulário, para ele já abrir preenchido. */
export function BudgetForm({ month, onDone }: { month: string; onDone: () => void }) {
  const budgets = useBudgets();
  const extras = useBudgetExtras(month);
  if (budgets.error || extras.error) {
    return (
      <p className="text-sm text-neg">
        Não foi possível carregar o orçamento. Confira se a tabela de orçamento foi criada no Supabase.
      </p>
    );
  }
  if (!budgets.data || !extras.data) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="size-6 animate-spin text-muted" />
      </div>
    );
  }
  return (
    <BudgetFields
      month={month}
      currentBase={baseFor(budgets.data, month)}
      currentExtras={extras.data}
      onDone={onDone}
    />
  );
}

function BudgetFields({
  month,
  currentBase,
  currentExtras,
  onDone,
}: {
  month: string;
  currentBase: number | null;
  currentExtras: BudgetExtra[];
  onDone: () => void;
}) {
  const [base, setBase] = useState(currentBase ?? 0);
  const [kept, setKept] = useState(currentExtras);
  const [added, setAdded] = useState<{ key: number; description: string; amount: number }[]>([]);
  const [newDescription, setNewDescription] = useState("");
  const [newAmount, setNewAmount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const label = monthLabel(month);
  const total = base + [...kept, ...added].reduce((s, e) => s + Number(e.amount), 0);

  function addExtra() {
    setError(null);
    if (!newDescription.trim()) return setError("Diga o que é o extra (ex.: Bônus).");
    if (newAmount <= 0) return setError("Informe o valor do extra.");
    setAdded((list) => [...list, { key: Date.now(), description: newDescription.trim(), amount: newAmount }]);
    setNewDescription("");
    setNewAmount(0);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newDescription.trim() || newAmount > 0) return setError("Toque em + para adicionar o extra antes de salvar.");
    setSaving(true);
    try {
      await saveMonthBudget({
        month,
        base,
        baseChanged: base !== currentBase,
        addExtras: added.map(({ description, amount }) => ({ description, amount })),
        removeExtraIds: currentExtras.filter((x) => !kept.some((k) => k.id === x.id)).map((x) => x.id),
      });
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="space-y-1.5">
        <span className="label">Quanto você ganha por mês</span>
        <div className="rounded-2xl bg-brand-soft py-5">
          <MoneyInput value={base} onChange={setBase} big autoFocus={currentBase === null} />
        </div>
        <p className="px-1 text-xs text-muted">
          Seu salário de todo mês. Vale a partir de <span className="capitalize">{label}</span> e continua nos
          próximos meses até você mudar.
        </p>
      </div>

      <div className="space-y-2">
        <span className="label">
          Extras de <span className="capitalize">{label}</span> (bônus, 13º, freela...)
        </span>
        {(kept.length > 0 || added.length > 0) && (
          <div className="card divide-y divide-line overflow-hidden">
            {kept.map((x) => (
              <ExtraRow
                key={x.id}
                description={x.description}
                amount={x.amount}
                onRemove={() => setKept((list) => list.filter((k) => k.id !== x.id))}
              />
            ))}
            {added.map((x) => (
              <ExtraRow
                key={x.key}
                description={x.description}
                amount={x.amount}
                onRemove={() => setAdded((list) => list.filter((a) => a.key !== x.key))}
              />
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input
            className="input min-w-0 flex-1"
            placeholder="Ex.: Bônus"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            maxLength={60}
          />
          <div className="w-36 shrink-0">
            <MoneyInput value={newAmount} onChange={setNewAmount} />
          </div>
          <button type="button" className="btn-icon shrink-0 border border-line" onClick={addExtra} aria-label="Adicionar extra">
            <Plus className="size-5" />
          </button>
        </div>
        <p className="px-1 text-xs text-muted">Extras valem só para este mês.</p>
      </div>

      <div className="card flex items-center justify-between p-4">
        <span className="text-sm font-medium">
          Para gastar em <span className="capitalize">{label}</span>
        </span>
        <span className="text-lg font-semibold tabular-nums">{money(total)}</span>
      </div>

      {error && <p className="text-sm text-neg">{error}</p>}

      <button className="btn-primary w-full" disabled={saving}>
        {saving && <Loader2 className="size-4 animate-spin" />}
        Salvar orçamento
      </button>
    </form>
  );
}

function ExtraRow({ description, amount, onRemove }: { description: string; amount: number; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1 truncate text-sm">{description}</span>
      <span className="shrink-0 text-sm font-semibold tabular-nums">{money(amount)}</span>
      <button type="button" className="btn-icon size-8" onClick={onRemove} aria-label={`Remover ${description}`}>
        <X className="size-4" />
      </button>
    </div>
  );
}
