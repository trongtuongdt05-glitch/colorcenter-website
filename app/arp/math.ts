export type Line = {
  name: string;
  w: number;
  h: number;
  n: number;
  unit: string;
  price: number;
};
export type Detail = {
  customer: string;
  title: string;
  lines: Line[];
  vat: number;
  discount: number;
  percent: boolean;
  note: string;
};
export type Quote = {
  id: number;
  project_id: string | null;
  data: Detail;
  total: number;
  state: string;
  created_at: string;
};
export function quantity(l: Line) {
  return (
    l.n *
    (l.unit === "m²" ? (l.w * l.h) / 1000000 : l.unit === "m" ? l.w / 1000 : 1)
  );
}
export const amount = (l: Line) => Math.round(quantity(l) * l.price);
export function totals(d: Detail) {
  const sub = d.lines.reduce((a, l) => a + amount(l), 0);
  const off = d.percent ? Math.round((sub * d.discount) / 100) : d.discount;
  const tax = Math.round(((sub - off) * d.vat) / 100);
  return { sub, off, tax, total: sub - off + tax };
}
