import { sheetTotals, type ExpenseSheet } from './expense-sheet-model';
import { expenseAmounts, type Expense } from './model';

export function expenseProjectTotals(sheets: ExpenseSheet[], expenses: Expense[]) {
  const projects = new Map<string, {spent:number; advance:number; balance:number; count:number; material:number; vat:number; labor:number; pit:number; legacy:number}>();
  const get = (id:string) => {
    const totals = projects.get(id) ?? {spent:0, advance:0, balance:0, count:0, material:0, vat:0, labor:0, pit:0, legacy:0};
    projects.set(id, totals);
    return totals;
  };
  for (const sheet of sheets) {
    const totals = get(sheet.order_id);
    const value = sheetTotals(sheet.details);
    totals.spent += value.spent;
    totals.material += value.material;
    totals.vat += value.vat;
    totals.labor += value.labor;
    totals.pit += value.pit;
    totals.advance += value.advance;
    totals.balance += value.balance;
    totals.count += 1;
  }
  for (const expense of expenses) {
    const totals = get(expense.order_id);
    const spent = expenseAmounts(expense).net;
    totals.spent += spent;
    totals.legacy += spent;
    totals.balance -= spent;
    totals.count += 1;
  }
  return projects;
}
