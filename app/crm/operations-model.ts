export const defaultOvertimeFactor = 1.5;
export const clock24Pattern = '(?:[01][0-9]|2[0-3]):[0-5][0-9]';
export const clock24 = new RegExp('^' + clock24Pattern + '$');

export type Employee = {archived_at?:string|null;auth_user_id?:string|null;id:string;code:string;name:string;phone:string;daily_rate:number};
export type StockMaterial = {archived_at?:string|null;id:string;code:string;name:string;unit:string;stock:number;unit_price:number};
export type Attendance = {shift_finish?:string|null;extra_start?:string|null;id:string;employee_id:string;order_id:string;work_day:string;start_time:string;end_time:string;break_minutes:number;overtime_factor:number;daily_rate:number;note:string;regular_minutes?:number;work_minutes:number};

export function attendancePay(item:Pick<Attendance,'regular_minutes'|'work_minutes'|'daily_rate'|'overtime_factor'>) {
  const regularMinutes = item.regular_minutes ?? Math.min(480,item.work_minutes);
  const extraMinutes = Math.max(0,item.work_minutes-regularMinutes);
  const base = Math.round(regularMinutes*item.daily_rate/480);
  const extra = Math.round(extraMinutes*Math.round(item.daily_rate*item.overtime_factor)/480);
  return {regularMinutes,extraMinutes,base,extra,total:base+extra};
}

export function shiftParts(start:string,finish:string,rest:number,extraStart:string,extraEnd:string){
 if(!clock24.test(start)||!clock24.test(finish)|| (extraStart&&!clock24.test(extraStart)) || (extraEnd&&!clock24.test(extraEnd)))return null;
 const minute=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
 const diff=(a:string,b:string)=>(minute(b)-minute(a)+1440)%1440;
 const base=diff(start,finish);
 const extra=extraStart?diff(extraStart,extraEnd):0;
 const gap=extraStart?diff(finish,extraStart):0;
 if(!Number.isInteger(rest)||rest<0||rest>=base||gap+rest>720||base+gap+extra>=1440||
    Boolean(extraStart)!==Boolean(extraEnd)||(extraStart&&!extra))return null;
 return {normal:base-rest,extra,gap,break_minutes:rest+gap};
}
