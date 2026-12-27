// Internal planning rate only; never a statutory tax determination.
export function planningTaxRate(): number | null {
  const raw = process.env.CRM_PLANNING_TAX_PCT?.trim();
  if (!raw || !/^\d{1,3}(\.\d{1,2})?$/.test(raw)) return null;
  const value = Number(raw);
  return value <= 100 ? value : null;
}
