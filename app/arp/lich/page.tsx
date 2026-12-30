import Page from "../page";
export {metadata} from "../page";
export default async function CalendarPage({searchParams}:{searchParams:Promise<Record<string,string>>}){
  const p=await searchParams;
  const day=typeof p.day==="string" && /^20\d\d-\d\d-\d\d$/.test(p.day)?p.day:"";
  return Page({searchParams:Promise.resolve({...p,tab:"calendar",day,month:day.slice(0,7)||p.month})});
}
