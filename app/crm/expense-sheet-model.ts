import { clock24, defaultOvertimeFactor } from './operations-model';

export type Material = {materialId?:string; area?:{width:number;height:number;pieces:number}; item:string; quantity:number; unitPrice:number; note:string};
export type OvertimeEntry = {day:string; hours:number; rate:number|null; note:string; start?:string; end?:string};
export type LaborAllowance = {description:string;amount:number};
export type Labor = {employeeId?:string; name:string; days:number; dailyRate:number; overtime:number; overtimeRate:number|null; workDay?:string; overtimeEntries?:OvertimeEntry[]; allowances?:LaborAllowance[]};
export type Advance = {day:string; amount:number; note:string; recipient?:string; employeeId?:string; scope?:'material'; fundCode?:string};
export const paymentSourceNames = {company:'Quỹ công ty',advance:'Quỹ tạm ứng nhân viên',employee:'Nhân viên chi hộ'} as const;
export type PaymentSource = keyof typeof paymentSourceNames;
export type SheetDetails = {
  payment?:{source:PaymentSource;employeeId?:string;employeeName?:string;amount?:number};
  attendanceId?:string;
  vat:number; pit:number; overtimeFactor:number;
  materials:Material[]; labor:Labor[]; advances:Advance[];
};
export type ExpenseSheet = {id:string; order_id:string; expense_day:string; revision:number; inventory_tracked?:boolean; details:SheetDetails};
export const defaultSheet:SheetDetails = {vat:8, pit:10, overtimeFactor:defaultOvertimeFactor, materials:[], labor:[], advances:[]};

export const areaQuantity = (area:{width:number;height:number;pieces:number}) => Math.round(area.width * area.height * area.pieces * 1000) / 1000;
export const materialAmount = (row:Material) => Math.round(row.quantity * row.unitPrice);
// Existing sheets store overtime and any override rate per workday.
export const hoursPerWorkday = 8;
export function hoursBetween(start?:string,end?:string) {
  if (!start || !end || !clock24.test(start) || !clock24.test(end) || end <= start) return null;
  const minutes = (time:string)=>Number(time.slice(0,2))*60 + Number(time.slice(3));
  return (minutes(end)-minutes(start))/60;
}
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
  const allowance = (row.allowances ?? []).reduce((sum,item)=>sum+item.amount,0);
  return {base, extra, allowance, gross:base + extra + allowance};
}
export function materialAdvanceTotals(sheet:SheetDetails) {
  const advance = sheet.advances.filter(row=>row.scope === 'material').reduce((sum,row)=>sum+row.amount,0);
  const base = sheet.materials.reduce((sum,row)=>sum+materialAmount(row),0);
  const fromAdvance = !sheet.payment || sheet.payment.source === 'advance';
  return {advance,balance:advance-(fromAdvance ? base+Math.round(base*sheet.vat/100) : 0)};
}

export function sheetTotals(sheet:SheetDetails) {
  const material = sheet.materials.reduce((sum,row)=>sum + materialAmount(row),0);
  const vat = Math.round(material * sheet.vat / 100);
  const labor = sheet.labor.reduce((sum,row)=>sum + wage(row,sheet.overtimeFactor).gross,0);
  const pit = Math.round(labor * sheet.pit / 100);
  const advance = sheet.advances.reduce((sum,row)=>sum + row.amount,0);
  const spent = material + vat + labor;
  return {material, vat, labor, pit, advance, spent, balance:advance-(!sheet.payment || sheet.payment.source === 'advance' ? spent : 0)};
}

export function advanceWalletPreview(balance:number,employeeId:string,draft:SheetDetails,saved?:SheetDetails) {
  const received = (details?:SheetDetails) => details?.advances.reduce((sum,row)=>
    sum + (row.employeeId === employeeId ? row.amount : 0),0) ?? 0;
  const oldPayment = saved?.payment;
  const oldDebit = oldPayment?.source === 'advance' && oldPayment.employeeId === employeeId ? oldPayment.amount ?? 0 : 0;
  const debit = draft.payment?.source === 'advance' && draft.payment.employeeId === employeeId ? sheetTotals(draft).spent : 0;
  const advanceChange = received(draft)-received(saved);
  return {balance,debit,oldDebit,advanceChange,after:balance + oldDebit + advanceChange - debit};
}

export { currency as sheetMoney } from './model';

export function expenseSheetTitle(project?: string) {
  return project ? `Phiếu chi · ${project}` : 'Phiếu chi';
}

export function expenseSheetDescription(sheet:ExpenseSheet, project?:string) {
  if (!sheet.details.attendanceId) return expenseSheetTitle(project);
  const worker = sheet.details.labor[0]?.name;
  return worker ? `Chấm công · ${worker}` : 'Chấm công';
}
