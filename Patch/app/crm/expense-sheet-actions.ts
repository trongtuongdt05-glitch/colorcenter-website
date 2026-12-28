'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { expenseAccess } from './expense-lock';
import { currentCrmUser } from '../../lib/crm-auth';
import { mutation, records, SupabaseRecordsError } from '../../lib/supabase';
import { parseDisplayDate } from './model';
import { defaultOvertimeFactor } from './operations-model';
import { areaQuantity, hoursBetween, sheetTotals } from './expense-sheet-model';

const url = '/crm?tab=expenses';
const uuid = z.string().uuid();
const displayDate = z.string().transform(value=>parseDisplayDate(value.trim())).pipe(z.string());
const amount = z.number().int().min(0).max(1_000_000_000_000);
const count = z.number().min(0).max(10000);
const name = z.string().trim().min(1).max(160);
const note = z.string().trim().max(500);
const shift = z.object({
  day:displayDate,hours:count,rate:amount.nullable(),note,start:z.string().max(5).optional(),end:z.string().max(5).optional(),
}).transform((entry,context)=>{
  const timed = Boolean(entry.start || entry.end);
  const hours = timed ? hoursBetween(entry.start,entry.end) : entry.hours;
  if (!hours) {
    context.addIssue({code:'custom',path:['hours'],message:'Giờ tăng ca không hợp lệ.'});
    return z.NEVER;
  }
  return {...entry,hours,rate:timed ? null : entry.rate};
});
const sheetSchema = z.object({
  payment:z.discriminatedUnion('source',[
    z.object({source:z.literal('company')}),
    z.object({source:z.literal('advance'),employeeId:uuid}),
    z.object({source:z.literal('employee'),employeeId:uuid}),
  ]).optional(),
  vat:z.number().min(0).max(100), pit:z.number().min(0).max(100), overtimeFactor:z.number().transform(()=>defaultOvertimeFactor),
  materials:z.array(z.object({materialId:uuid.optional(),area:z.object({width:count.positive(),height:count.positive(),pieces:count.int().positive()}).optional(),item:name,quantity:count.positive(),unitPrice:amount,note}).superRefine((row,ctx)=>{if(row.area && (areaQuantity(row.area)!==row.quantity || row.materialId)) ctx.addIssue({code:"custom",path:["quantity"],message:"Diện tích không hợp lệ."});})).max(50),
  labor:z.array(z.object({employeeId:uuid.optional(),name,days:count,dailyRate:amount,overtime:count,overtimeRate:amount.nullable(),workDay:displayDate.optional(),
    overtimeEntries:z.array(shift).max(50).optional(), allowances:z.array(z.object({description:name,amount})).max(50).optional()})).max(50),
  advances:z.array(z.object({day:displayDate,amount:amount.positive(),note,recipient:z.string().trim().max(160).optional(),employeeId:uuid.optional(),scope:z.literal('material').optional(),fundCode:z.string().trim().max(60).optional()})).max(50),
});

export type ExpenseSheetState = {message?:string; fields?:Record<string,string>};

export async function saveExpenseSheet(_previous:ExpenseSheetState, form: FormData):Promise<ExpenseSheetState> {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const row = z.object({id:uuid,order_id:uuid,expense_day:displayDate,revision:z.string().regex(/^\d{0,9}$/)}).safeParse(Object.fromEntries(form));
  let details:unknown;
  try { details = JSON.parse(String(form.get('details') ?? '')); }
  catch { return {message:'Kiểm tra lại dữ liệu của phiếu.'}; }
  const parsed = sheetSchema.safeParse(details);
  if (!row.success || !parsed.success) {
    const fields:Record<string,string> = {};
    for (const issue of row.error?.issues ?? []) {
      if (issue.path[0] === 'order_id') fields.order_id = 'Chọn một dự án.';
      if (issue.path[0] === 'expense_day') fields.expense_day = 'Nhập ngày hợp lệ theo dd/mm/yyyy.';
    }
    for (const issue of parsed.error?.issues ?? []) {
      const field = issue.path.at(-1);
      fields[issue.path.join('.')] = field === 'hours' ? 'Nhập giờ kết thúc sau giờ bắt đầu trong cùng ngày.' : field === 'day' ? 'Nhập ngày hợp lệ theo dd/mm/yyyy.'
        : field === 'name' || field === 'item' ? 'Nhập tên cho dòng này.'
        : field === 'amount' || field === 'quantity' ? 'Nhập số lớn hơn 0.'
        : 'Kiểm tra giá trị này.';
    }
    return {message:'Kiểm tra các trường được đánh dấu trước khi lưu.',fields};
  }
  const totals = sheetTotals(parsed.data);
  if (parsed.data.payment && parsed.data.payment.source !== 'company' && !totals.spent)
    return {message:'Phiếu phải có khoản chi để sử dụng nguồn chi theo nhân viên.'};
  if ((!parsed.data.materials.length && !parsed.data.labor.length && !parsed.data.advances.length) ||
    totals.spent > 1_000_000_000_000 || totals.advance > 1_000_000_000_000)
    return {message:'Thêm ít nhất một dòng hoặc kiểm tra tổng tiền trên phiếu.'};
  const {id,revision,...fields} = row.data;
  let stale = false;
  let locked = false;
  try {
    const payment = parsed.data.payment;
    const payerId = payment && 'employeeId' in payment ? payment.employeeId : undefined;
    const employeeIds = [...new Set([
      ...parsed.data.advances.flatMap(item=>item.employeeId ? [item.employeeId] : []),
      ...(payerId ? [payerId] : []),
    ])];
    let employeeName: string | undefined;
    if (employeeIds.length) {
      const employees = await records<{id:string;name:string;archived_at:string|null}>(
        `crm_employees?id=in.(${employeeIds.join(',')})&select=id,name,archived_at`);
      const names = new Map(employees.map(employee=>[employee.id,employee]));
      const [previous] = revision ? await records<{details:typeof parsed.data}>(
        `crm_expense_sheets?id=eq.${id}&revision=eq.${revision}&select=details`) : [];
      const historicalIds = new Set(previous?.details.advances.map(item=>item.employeeId));
      if (payerId) {
        const payer = names.get(payerId);
        const previousPayment = previous?.details.payment;
        const oldPayer = previousPayment && 'employeeId' in previousPayment ? previousPayment.employeeId : undefined;
        if (!payer || (payer.archived_at && oldPayer !== payer.id))
          return {message:'Nhân viên thanh toán đã rời danh mục. Vui lòng chọn lại.'};
        employeeName = payer.name;
        if (payment?.source === 'advance') {
          try {
            await records(`crm_employee_wallet_balances?id=eq.${payer.id}&select=id&limit=1`);
          } catch {
            return {message:'Chưa kết nối được sổ quỹ. Cập nhật cơ sở dữ liệu CRM trước khi lưu nguồn tạm ứng.'};
          }
        }
      }
      for (const item of parsed.data.advances) {
        if (!item.employeeId) continue;
        const employee = names.get(item.employeeId);
        if (!employee || (employee.archived_at && !historicalIds.has(employee.id)))
          return {message:'Người tạm ứng đã rời danh mục. Vui lòng chọn lại.'};
        item.recipient = employee.name;
      }
    }
    const payload = {...fields,
      ...(parsed.data.materials.some(item=>item.materialId) ? {inventory_tracked:true} : {}),
      details:{
      ...parsed.data,
      ...(payment ? {payment:{...payment,employeeName,amount:totals.spent}} : {}),
    }};
    if (revision === '') await records('crm_expense_sheets?on_conflict=id',mutation('POST',{...payload,id},'resolution=ignore-duplicates,return=minimal'));
    else {
      const access = actor.role === 'manager' ? await expenseAccess('crm_expense_sheets',id,fields.order_id) : null;
      locked = access?.locked ?? false;
      if (!locked) {
        const scope = access ? '&order_id=eq.' + access.orderId : '';
        const rows = await records(`crm_expense_sheets?id=eq.${id}&revision=eq.${revision}&details->>attendanceId=is.null${scope}`,mutation('PATCH',{...payload,revision:Number(revision)+1},'return=representation'));
        stale = rows.length === 0;
      }
    }
  } catch (error) {
    if (error instanceof SupabaseRecordsError) {
      if (error.code === 'CC006') return {message:'Thao tác làm âm quỹ tạm ứng. Đối chiếu người nhận và số dư trước khi lưu.'};
      if (error.code === 'CC001') return {message:'Vật tư đã lưu trữ hoặc không còn trong kho. Kiểm tra mã vật tư.'};
      if (error.code === 'CC002') return {message:'Tồn kho không đủ. Kiểm tra số lượng của các mã vật tư trên phiếu.'};
      if (parsed.data.materials.some(item=>item.materialId) && ['PGRST204','42703'].includes(error.code ?? ''))
        return {message:'Chưa cài đồng bộ tồn kho. Chạy crm-material-stock-sync.sql trên Supabase trước khi lưu.'};
    }
    return {message:'Chưa lưu được phiếu. Vui lòng thử lại.'};
  }
  if (locked) return {message:'Phiếu đang khóa chỉnh sửa trong thời gian thi công.'};
  if (stale) return {message:'Phiếu đã thay đổi ở phiên khác. Kiểm tra lại trước khi ghi đè.'};
  revalidatePath('/crm');
  redirect(url + '&sheet=' + id + '&saved=1#phieu-chi');
}

export async function deleteExpenseSheet(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const id = uuid.safeParse(form.get('id'));
  if (!id.success) redirect(url + '&error=input');
  let locked = false;
  try {
    const access = actor.role === 'manager' ? await expenseAccess('crm_expense_sheets',id.data) : null;
    locked = access?.locked ?? false;
    if (!locked) {
      const scope = access ? '&order_id=eq.' + access.orderId : '';
      const rows = await records('crm_expense_sheets?id=eq.' + id.data + scope + '&details->>attendanceId=is.null',{method:'DELETE',headers:{Prefer:'return=representation'}});
      if (!rows.length) throw new Error('Expense missing');
    }
  } catch {
    redirect(url + '&error=save');
  }
  if (locked) redirect(url + '&error=expense-locked');
  revalidatePath('/crm');
  redirect(url + '&saved=1');
}
