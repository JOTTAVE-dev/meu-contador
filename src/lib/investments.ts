import type { Investment } from "./types";

/** Aplicação soma no que está guardado, resgate tira. */
const signed = (i: Investment) => (i.kind === "aplicacao" ? 1 : -1) * Number(i.amount);

/** Quanto está guardado até a data (inclusive): aplicações − resgates. */
export function savedUntil(list: Investment[] = [], dateISO: string) {
  return list.filter((i) => i.date <= dateISO).reduce((s, i) => s + signed(i), 0);
}

/** Movimento do mês ("AAAA-MM"): quanto foi aplicado, resgatado e o líquido. */
export function monthFlows(list: Investment[] = [], month: string) {
  const inMonth = list.filter((i) => i.date.startsWith(month));
  const applied = inMonth.filter((i) => i.kind === "aplicacao").reduce((s, i) => s + Number(i.amount), 0);
  const redeemed = inMonth.filter((i) => i.kind === "resgate").reduce((s, i) => s + Number(i.amount), 0);
  return { items: inMonth, applied, redeemed, net: applied - redeemed };
}

/** Saldo de cada investimento até a data, do maior para o menor (só os que têm saldo). */
export function savedByAsset(list: Investment[] = [], dateISO: string): [string, number][] {
  const map = new Map<string, number>();
  for (const i of list) {
    if (i.date > dateISO) continue;
    map.set(i.asset, (map.get(i.asset) ?? 0) + signed(i));
  }
  return [...map.entries()].filter(([, v]) => v > 0.004).sort((a, b) => b[1] - a[1]);
}
