import { monthStart } from "./format";
import type { Budget, BudgetExtra } from "./types";

/** Salário que vale no mês: o último cadastrado a partir deste mês ou antes. */
export function baseFor(budgets: Budget[] = [], month: string): number | null {
  const start = monthStart(month);
  let found: Budget | null = null;
  for (const b of budgets) {
    if (b.start_month <= start && (!found || b.start_month > found.start_month)) found = b;
  }
  return found ? Number(found.amount) : null;
}

/** Orçamento do mês = salário + extras. null quando ainda não foi definido. */
export function monthBudget(budgets: Budget[] | undefined, extras: BudgetExtra[] | undefined, month: string) {
  const base = baseFor(budgets, month);
  const extrasTotal = (extras ?? []).reduce((s, e) => s + Number(e.amount), 0);
  if (base === null && extrasTotal === 0) return null;
  return { base: base ?? 0, extras: extrasTotal, total: (base ?? 0) + extrasTotal };
}
