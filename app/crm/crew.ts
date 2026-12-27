export type CrewMember = {name:string; commission:number|null; employeeId?:string};

const prefix = 'crew-v1:';

export function readCrew(value?:string):CrewMember[] {
  if (!value) return [];
  if (value.startsWith(prefix)) {
    try {
      const rows:unknown = JSON.parse(value.slice(prefix.length));
      if (Array.isArray(rows) && rows.every(row => row && typeof row.name === 'string' &&
        (row.commission === null || (typeof row.commission === 'number' && row.commission >= 0 && row.commission <= 100)))) return rows;
    } catch {
      // Fall through for existing unstructured names.
    }
  }
  return value.split(/\r?\n/).map(name=>({name,commission:null}));
}

export function writeCrew(rows:CrewMember[]) {
  const crew = rows.map(row=>({...row,name:row.name.trim()})).filter(row=>row.name);
  return crew.length ? prefix + JSON.stringify(crew) : '';
}
