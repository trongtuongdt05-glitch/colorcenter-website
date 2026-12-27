export type Employee = {archived_at?:string|null;auth_user_id?:string|null;id:string;code:string;name:string;phone:string;daily_rate:number};
export type StockMaterial = {archived_at?:string|null;id:string;code:string;name:string;unit:string;stock:number;unit_price:number};
export type Attendance = {id:string;employee_id:string;order_id:string;work_day:string;start_time:string;end_time:string;break_minutes:number;overtime_factor:number;daily_rate:number;note:string;work_minutes:number};
