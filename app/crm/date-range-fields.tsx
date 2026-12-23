import { DateField } from './fields';
import type { crmDateRange } from './date-range';

export function DateRangeFields({range}: {range:ReturnType<typeof crmDateRange>}) {
  return <>
    <DateField key={'from:' + range.start} name="from" initial={range.start} label="Từ ngày"/>
    <DateField key={'to:' + range.end} name="to" initial={range.end} label="Đến ngày"/>
  </>;
}
