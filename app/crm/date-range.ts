import { dateLabel, parseDisplayDate } from './model';

export function crmDateRange(from?: string | null, to?: string | null) {
  const start = from ? parseDisplayDate(from) : null;
  const end = to ? parseDisplayDate(to) : null;
  const error = (from && !start) || (to && !end)
    ? 'Nhập ngày theo định dạng dd/mm/yyyy.'
    : start && end && start > end ? 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.' : '';
  const query = new URLSearchParams();
  if (start) query.set('from', dateLabel(start));
  if (end) query.set('to', dateLabel(end));
  return {
    start, end, error, query:query.toString(),
    active: Boolean(start || end) && !error,
    includes: (day:string) => Boolean(error || ((!start || day >= start) && (!end || day <= end))),
  };
}
