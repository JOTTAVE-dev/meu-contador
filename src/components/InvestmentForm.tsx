"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { db, useInvestments } from "@/lib/data";
import { todayISO } from "@/lib/format";
import type { Investment, InvestmentKind } from "@/lib/types";
import { MoneyInput, Segmented } from "./ui";

export function InvestmentForm({ investment, onDone }: { investment?: Investment; onDone: () => void }) {
  const [kind, setKind] = useState<InvestmentKind>(investment?.kind ?? "aplicacao");
  const [amount, setAmount] = useState(investment?.amount ?? 0);
  const [asset, setAsset] = useState(investment?.asset ?? "");
  const [date, setDate] = useState(investment?.date ?? todayISO());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: all } = useInvestments();

  // nomes já usados, para escolher com um toque
  const assets = [...new Set(all?.map((i) => i.asset))];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (amount <= 0) return setError("Informe o valor.");
    if (!asset.trim()) return setError("Diga onde está o investimento.");
    setSaving(true);
    try {
      await db.saveInvestment({ kind, amount, asset: asset.trim(), date }, investment?.id);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  async function remove() {
    if (!investment || !confirm("Excluir esta movimentação?")) return;
    setSaving(true);
    try {
      await db.deleteInvestment(investment.id);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <Segmented
        options={[
          { id: "aplicacao", label: "Aplicação" },
          { id: "resgate", label: "Resgate" },
        ]}
        value={kind}
        onChange={setKind}
      />

      <div className="rounded-2xl bg-brand-soft py-5">
        <p className="mb-1 text-center text-xs text-muted">
          {kind === "aplicacao" ? "Quanto você guardou" : "Quanto você tirou"}
        </p>
        <MoneyInput value={amount} onChange={setAmount} big autoFocus={!investment} />
      </div>

      <label className="block space-y-1.5">
        <span className="label">Onde está?</span>
        <input
          className="input"
          placeholder="Ex.: CDB Inter, Poupança, Tesouro Selic"
          value={asset}
          onChange={(e) => setAsset(e.target.value)}
          maxLength={60}
        />
      </label>
      {assets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {assets.map((a) => (
            <button key={a} type="button" className="chip" aria-pressed={asset === a} onClick={() => setAsset(a)}>
              {a}
            </button>
          ))}
        </div>
      )}

      <label className="block space-y-1.5">
        <span className="label">Dia</span>
        <input
          className="input appearance-none"
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>

      <p className="text-xs text-muted">
        Aplicações e resgates não entram como gasto ou entrada: o dinheiro continua seu, só muda de lugar.
      </p>

      {error && <p className="text-sm text-neg">{error}</p>}

      <div className="flex gap-3">
        {investment && (
          <button type="button" className="btn-ghost text-neg" onClick={remove} disabled={saving} aria-label="Excluir">
            <Trash2 className="size-5" />
          </button>
        )}
        <button className="btn-primary flex-1" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {investment ? "Salvar alterações" : kind === "aplicacao" ? "Adicionar aplicação" : "Adicionar resgate"}
        </button>
      </div>
    </form>
  );
}
