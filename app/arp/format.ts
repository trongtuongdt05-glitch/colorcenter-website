export const currency = (n: number) => n.toLocaleString("en-US") + " đ";
export const vietnamDay = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
export const dateLabel = (s: string) =>
  s.slice(0, 10).split("-").reverse().join("/");
