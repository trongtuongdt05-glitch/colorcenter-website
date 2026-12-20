import { records } from '../../lib/supabase';

export async function allRows<T>(table: string, filters: Record<string, string> = {}) {
  const result: T[] = [];
  const limit = 200;
  for (let offset = 0; ; offset += limit) {
    const query = new URLSearchParams({...filters, order:'id.asc', offset:String(offset), limit:String(limit)});
    const batch = await records<T>(table + '?' + query);
    result.push(...batch);
    if (batch.length < limit) return result;
  }
}

