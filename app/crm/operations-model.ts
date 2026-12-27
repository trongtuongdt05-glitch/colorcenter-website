export const defaultOvertimeFactor = 1.5;
export const clock24Pattern = '(?:[01][0-9]|2[0-3]):[0-5][0-9]';
export const clock24 = new RegExp('^' + clock24Pattern + '$');

export type Employee = {archived_at?:string|null;auth_user_id?:string|null;id:string;code:string;name:string;phone:string;daily_rate:number};
export type StockMaterial = {archived_at?:string|null;id:string;code:string;name:string;unit:string;stock:number;unit_price:number};
export type Attendance = {id:string;employee_id:string;order_id:string;work_day:string;start_time:string;end_time:string;break_minutes:number;overtime_factor:number;daily_rate:number;note:string;regular_minutes?:number;work_minutes:number};

export function attendancePay(item:Pick<Attendance,'regular_minutes'|'work_minutes'|'daily_rate'|'overtime_factor'>) {
  const regularMinutes = item.regular_minutes ?? Math.min(480,item.work_minutes);
  const extraMinutes = Math.max(0,item.work_minutes-regularMinutes);
  const base = Math.round(regularMinutes*item.daily_rate/480);
  const extra = Math.round(extraMinutes*Math.round(item.daily_rate*item.overtime_factor)/480);
  return {regularMinutes,extraMinutes,base,extra,total:base+extra};
}
