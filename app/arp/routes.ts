export const routes: Record<string, string> = {
  home: "",
  settle: "quyet-toan",
  customer: "khach-hang",
  project: "du-an",
  quotes: "bao-gia",
  order: "don-hang",
  sign: "hop-dong",
  change: "phu-luc",
  files: "ho-so",
  production: "san-xuat",
  search: "tim-kiem",
  alerts: "nhac-viec",
  tasks: "thi-cong",
  docs: "tai-lieu",
  debt: "cong-no",
  receipt: "thu-tien",
  expense: "chi-phi",
  invoices: "hoa-don",
  profit: "lai-lo",
  report: "bao-cao",
  annual: "nam",
  finance: "tai-chinh",
  item: "vat-tu",
  stockin: "nhap-kho",
  stockout: "xuat-kho",
  supplier: "nha-cung-cap",
  payable: "no-nha-cung-cap",
  calendar: "lich",
  team: "nhan-vien",
  shift: "cham-cong",
  times: "bang-cong",
  pay: "luong",
  edit: "chinh-sua",
  audit: "nhat-ky",
  accounts: "phan-quyen",
};
export const pathFor = (t: string) =>
  Object.hasOwn(routes, t) && routes[t] ? "/arp/" + routes[t] : "/arp";
export function clean(h: string) {
  if (!/^(?:\/arp)?\?tab=/.test(h)) return h;
  const u = new URL(h, "https://local/arp"),
    t = u.searchParams.get("tab") || "";
  if (!Object.hasOwn(routes, t)) return h;
  u.searchParams.delete("tab");
  for (const [k, v] of [...u.searchParams]) if (!v) u.searchParams.delete(k);
  return pathFor(t) + u.search + u.hash;
}
