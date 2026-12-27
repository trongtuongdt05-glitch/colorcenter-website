export type Material = {materialId?:string; item:string; quantity:number; unitPrice:number; note:string};
export type OvertimeEntry = {day:string; hours:number; rate:number|null; note:string};
export type Labor = {name:string; days:number; dailyRate:number; overtime:number; overtimeRate:number|null; workDay?:string; overtimeEntries?:OvertimeEntry[]};
export type Advance = {day:string; amount:number; note:string; recipient?:string};
export type SheetDetails = {
  attendanceId?:string;
  vat:number; pit:number; overtimeFactor:number;
  materials:Material[]; labor:Labor[]; advances:Advance[];
};
export type ExpenseSheet = {id:string; order_id:string; expense_day:string; revision:number; details:SheetDetails};
export const defaultSheet:SheetDetails = {vat:8, pit:10, overtimeFactor:1.5, materials:[], labor:[], advances:[]};

export const materialAmount = (row:Material) => Math.round(row.quantity * row.unitPrice);
// Existing sheets store overtime and any override rate per workday.
export const hoursPerWorkday = 8;
export const overtimeHours = (row:Labor) => Math.round((row.overtimeEntries
  ? row.overtimeEntries.reduce((sum,entry)=>sum + entry.hours,0)
  : row.overtime * hoursPerWorkday) * 100) / 100;
export const overtimeRate = (row:Labor, factor:number) => row.overtimeRate ?? Math.round(row.dailyRate * factor);
export const overtimeHourlyRate = (row:Labor,factor:number) => overtimeRate(row,factor) / hoursPerWorkday;
export const overtimeEntryAmount = (entry:OvertimeEntry,row:Labor,factor:number) =>
  Math.round(entry.hours * (entry.rate ?? overtimeHourlyRate(row,factor)));
export function wage(row:Labor, factor:number) {
  const base = Math.round(row.days * row.dailyRate);
  const extra = row.overtimeEntries
    ? row.overtimeEntries.reduce((sum,entry)=>sum + overtimeEntryAmount(entry,row,factor),0)
    : Math.round(row.overtime * overtimeRate(row,factor));
  return {base, extra, gross:base + extra};
}
export function sheetTotals(sheet:SheetDetails) {
  const material = sheet.materials.reduce((sum,row)=>sum + materialAmount(row),0);
  const vat = Math.round(material * sheet.vat / 100);
  const labor = sheet.labor.reduce((sum,row)=>sum + wage(row,sheet.overtimeFactor).gross,0);
  const pit = Math.round(labor * sheet.pit / 100);
  const advance = sheet.advances.reduce((sum,row)=>sum + row.amount,0);
  const spent = material + vat + labor;
  return {material, vat, labor, pit, advance, spent, balance:advance-spent};
}

const ledgerMoney = new Intl.NumberFormat('en-US', {maximumFractionDigits:0});
export const sheetMoney = (value:number) => ledgerMoney.format(value) + ' đ';

export function expenseSheetTitle(project?: string) {
  return project ? `Phiếu chi · ${project}` : 'Phiếu chi';
}
