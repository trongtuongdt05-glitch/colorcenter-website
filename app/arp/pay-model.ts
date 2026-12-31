import type { Entry } from "./store";
export type Rate = {
  id: string;
  name: string;
  department: string;
  rate: number;
  ot_rate: number;
  allowance: number;
};
export type Change = {
  award_id?: string;
  salary_tax?: boolean;
  id: string;
  employee: string;
  employee_name: string;
  kind: string;
  day: string;
  amount: number;
  note: string;
  voided: boolean;
  reason: string;
};
export type Period = {
  id: string;
  seq: number;
  period: string;
  locked: boolean;
  note: string;
  actor: string;
  created_at: string;
};
export type Payment = Change & { supplier: string };
export const kinds: Record<string, string> = {
  bonus: "Thưởng",
  extra: "Phụ cấp bổ sung",
  advance: "Tạm ứng",
  deduct: "Khấu trừ khác",
  salary_tax: "TNCN tiền lương (không gồm hoa hồng)",
};
export function wages(events: Entry[], changes: Change[]) {
  const shifts = events.filter(
    (e) => e.kind === "shift" && e.approved && !e.cancelled,
  );
  const cash = (k: string) =>
    changes.reduce((a, c) => a + (!c.voided && c.kind === k ? c.amount : 0), 0);
  const gross = shifts.reduce((s, e) => s + e.amount, 0);
  const allowance = shifts.reduce((s, e) => s + e.allowance, 0);
  const ot = shifts.reduce((s, e) => s + Math.round(e.ot_rate * e.overtime), 0);
  const base = gross - ot - allowance,
    bonus = cash("bonus"),
    extra = cash("extra"),
    advance = cash("advance"),
    deduct = cash("deduct");
  const hours = +shifts.reduce((n, e) => n + e.qty, 0).toFixed(3),
    overtime = +shifts.reduce((n, e) => n + e.overtime, 0).toFixed(3);
  return {
    base,
    ot,
    allowance,
    bonus,
    extra,
    advance,
    deduct,
    hours,
    overtime,

    net: gross + bonus + extra - advance - deduct,
  };
}
export function summary(es: Entry[], cs: Change[]) {
  const sum = (...keys: string[]) =>
    es.reduce(
      (n, e) => n + (!e.cancelled && keys.includes(e.kind) ? e.amount : 0),
      0,
    );
  const sales = sum("order", "change"),
    paid = sum("receipt"),
    material = sum("stockout"),
    direct = sum("expense"),
    labor = sum("shift");
  const overhead = cs.reduce(
    (n, c) =>
      n + (!c.voided && ["bonus", "extra"].includes(c.kind) ? c.amount : 0),
    0,
  );
  return [
    sales,
    paid,
    material,
    direct,
    labor,
    overhead,
    sales - material - direct - labor - overhead,
  ];
}

export function breakdown(changes: Change[]) {
  const linked = (k: string) =>
    changes.reduce(
      (s, c) => s + (c.award_id && !c.voided && c.kind === k ? c.amount : 0),
      0,
    );
  return {
    commission: linked("bonus"),
    pit: linked("deduct"),
    salaryPit: changes.reduce(
      (n, c) =>
        n + (c.salary_tax && !c.voided && c.kind === "deduct" ? c.amount : 0),
      0,
    ),
  };
}
export function changeTitle(c: Change) {
  return c.salary_tax
    ? "TNCN tiền lương"
    : c.award_id
      ? c.kind === "bonus"
        ? "Hoa hồng"
        : "TNCN hoa hồng"
      : kinds[c.kind];
}
