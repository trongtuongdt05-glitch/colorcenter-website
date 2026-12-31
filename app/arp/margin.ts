export type Margin = {
  id: string;
  code: number;
  title: string;
  customer: string;
  due: string;
  sales: number;
  paid: number;
  material: number;
  direct: number;
  labor: number;
  pending: number;
  gross: number;
  tax: number;
};
export type Award = {
  id: string;
  batch: string;
  employee: string;
  employee_name: string;
  day: string;
  duty: string;
  method: string;
  tax_input: number;
  gross: number;
  tax: number;
  basis: number;
  reserve: number;
  author: string;
  created_at: string;
  voided: boolean;
  note: string;
  reason: string;
  void_at?: string;
};
export type Person = {
  id: string;
  name: string;
  hours: number;
  ot: number;
  cost: number;
  shifts: number;
  pending: number;
  profile: boolean;
};
export function margin(m: Margin) {
  const cost = m.material + m.direct + m.labor,
    before = m.sales - cost,
    after = before - m.gross,
    remaining = m.sales - m.paid,
    limit = Math.max(0, Math.min(m.paid, m.sales) - cost - m.gross);
  return {
    cost,
    before,
    after,
    remaining,
    limit,
    percent: m.sales ? Math.round((after / m.sales) * 1000) / 10 : 0,
  };
}
export function pct(value: number, rate: number) {
  if (
    !Number.isSafeInteger(value) ||
    !Number.isFinite(rate) ||
    rate < 0 ||
    rate > 100
  )
    return 0;
  return Number(
    (BigInt(value) * BigInt(Math.round(rate * 100)) + BigInt(5000)) /
      BigInt(10000),
  );
}
export function split(total: number, weights: number[]) {
  const all = weights.reduce((a, b) => a + b, 0);
  if (!all) return weights.map(() => 0);
  let cumulative = 0,
    prev = 0;
  return weights.map((n) => {
    cumulative += n;
    const next = Math.round(total * (cumulative / all)),
      part = next - prev;
    prev = next;
    return part;
  });
}
