import type { Employee, StockMaterial } from './operations-model';
import { ActionIcon } from './action-icon';
import { DesignLink } from './design-link';
import { designUrl } from './design-url';
import Link from 'next/link';
import { savePayment, deletePayment, saveOrder } from './actions';
import { DateField, MoneyField, ScheduleFields, OrderSubmit, CrewFields, DeletePaymentButton } from './fields';
import { currency, dateLabel, installDuration, orderUrl, sources, stages, type Order, type Payment } from './model';

export function OrderForm({order, payments, today, feedback, paymentId, employees, materials}: {order?:Order;payments:Payment[];today:string;feedback?:React.ReactNode;paymentId?:string;employees:Employee[];materials:StockMaterial[]}) {
  const paymentToEdit = payments.find(payment => payment.id === paymentId);
  return <section className="crm-card crm-order-editor" id="don-hang">
    <div className="crm-toolbar">
      <h2>{order ? 'Chi tiết đơn hàng' : 'Tạo đơn hàng'}</h2>
      <Link href="/crm?tab=orders">Quay lại danh sách</Link>
    </div>
    {feedback}
    <form className="crm-fields" action={saveOrder}>
      <input type="hidden" name="id" value={order?.id ?? crypto.randomUUID()}/>
      <input type="hidden" name="edit" value={order ? '1' : '0'}/>
      <h3 className="crm-full">Thông tin đơn hàng</h3>
      <label>Tên KH/Công trình<input name="title" required maxLength={200} defaultValue={order?.title}/></label>
      <label>Số điện thoại<input name="phone" type="tel" maxLength={32} defaultValue={order?.phone}/></label>
      <label>Địa chỉ công trình<input name="address" maxLength={300} defaultValue={order?.address}/></label>
      {employees.length > 0 && <label>Chọn người phụ trách<select name="assignee_employee_id" defaultValue={order?.assignee_employee_id ?? ''}>
        <option value="">Dùng tên nhập bên dưới</option>{employees.map(employee=><option key={employee.id} value={employee.id}>{employee.code} · {employee.name}</option>)}
      </select></label>}
      <label>{employees.length ? 'Tên người phụ trách (nhập tay)' : 'Người phụ trách'}<input name="assignee" maxLength={100} defaultValue={order?.assignee}/></label>
      <label>Trạng thái<select name="status" defaultValue={order?.status}>{stages.map(stage=><option key={stage}>{stage}</option>)}</select></label>
      <label>Nguồn<select name="source" defaultValue={order?.source ?? ''}><option value="">Chưa xác định</option>{sources.map(source => <option key={source}>{source}</option>)}</select></label>
      <label className="crm-design-field">Link thiết kế<input name="designer" type="url" maxLength={2048} placeholder="https://drive.google.com/…" defaultValue={designUrl(order?.designer) ? order?.designer : ''}/><small>Dán đường dẫn Google Drive hoặc URL thiết kế.</small>{order?.designer && <DesignLink value={order.designer}/>}</label>
      <CrewFields initial={order?.crew} employees={employees}/>
      {materials.length > 0 && <details className="crm-full crm-extra" open={Boolean(order?.material_ids?.length)}>
        <summary>Vật tư dự kiến</summary>
        <input type="hidden" name="materials_present" value="1"/>
        <div className="crm-material-options">{materials.map(item=><label key={item.id}>
          <input type="checkbox" name="material_ids" value={item.id} defaultChecked={order?.material_ids?.includes(item.id)}/>
          {item.code} · {item.name} ({item.unit})
        </label>)}</div>
      </details>}
      <label>Hoa hồng quản lý (%)<input name="commission_pct" type="number" min="0" max="100" step=".01" required defaultValue={order?.commission_pct ?? 0}/></label>
      <MoneyField label="Tổng tiền dự án trước thuế (₫)" initial={order?.amount ?? 0}/>
      <h3 className="crm-full">Lịch thi công và thanh toán</h3>
      <ScheduleFields start={order?.install_day} duration={order ? installDuration(order) : ''}/>
      <DateField name="payment_due" initial={order?.payment_due} label="Ngày hẹn thanh toán"/>
      <DateField name="acceptance_day" initial={order?.acceptance_day} label="Ngày ký nghiệm thu"/>
      <DateField name="warranty_until" initial={order?.warranty_until} label="Hạn bảo hành"/>
      <label className="crm-full">Hạng mục và ghi chú<textarea name="notes" maxLength={3000} defaultValue={order?.notes}/></label>
      <DateField name="closed_day" initial={order?.closed_day ?? today} label="Ngày chốt đơn" required/>
      <details className="crm-full crm-extra">
        <summary>Thông tin theo dõi bổ sung</summary>
        <div className="crm-fields">
          <DateField name="survey_day" initial={order?.survey_day} label="Ngày khảo sát"/>
        </div>
      </details>
      <div className="crm-full"><OrderSubmit editing={Boolean(order)}/></div>
    </form>
    {order && <div className="crm-payments">
      <h3>Các khoản đã thu</h3>
      {payments.length > 0 && <ul className="crm-payment-list">{payments.map(payment=><li key={payment.id}>
        <span>{dateLabel(payment.paid_day)} · <strong>{currency(payment.amount)}</strong>{payment.note && ' · ' + payment.note}</span>
        <div className="crm-expense-actions">
          <Link className="crm-expense-icon" href={`${orderUrl(order.id)}&payment=${payment.id}#khoan-thu`} title="Sửa khoản thu" aria-label="Sửa khoản thu"><ActionIcon kind="edit"/></Link>
          <form action={deletePayment}>
            <input type="hidden" name="id" value={payment.id}/>
            <input type="hidden" name="order_id" value={order.id}/>
            <DeletePaymentButton/>
          </form>
        </div>
      </li>)}</ul>}
      <form id="khoan-thu" className="crm-fields" action={savePayment} key={paymentToEdit?.id ?? 'new-payment'}>
        <input type="hidden" name="id" value={paymentToEdit?.id ?? crypto.randomUUID()}/>
        <input type="hidden" name="order_id" value={order.id}/>
        <input type="hidden" name="edit" value={paymentToEdit ? '1' : '0'}/>
        <DateField name="paid_day" initial={paymentToEdit?.paid_day ?? today} label="Ngày nhận tiền" required/>
        <MoneyField label="Số tiền (₫)" initial={paymentToEdit?.amount}/>
        <label className="crm-full">Ghi chú khoản thu<input name="note" maxLength={300} defaultValue={paymentToEdit?.note}/></label>
        <div className="crm-full crm-expense-actions">
          <button className="button outline">{paymentToEdit ? 'Lưu khoản thu' : 'Ghi nhận khoản thu'}</button>
          {paymentToEdit && <Link href={orderUrl(order.id) + '#khoan-thu'}>Hủy sửa</Link>}
        </div>
      </form>
    </div>}
  </section>;
}
