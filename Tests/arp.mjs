import { totals, quantity } from "../app/arp/math.ts";
import assert from "node:assert/strict";
const line = {
  name: "Alu",
  w: 5000,
  h: 1200,
  n: 1,
  unit: "m²",
  price: 1000000,
};
assert.equal(quantity(line), 6);
assert.equal(quantity({ ...line, unit: "m", n: 2 }), 10);
const data = {
  lines: [
    line,
    { ...line, n: 10, unit: "Chữ", price: 250000 },
    { ...line, unit: "Gói", price: 1500000 },
  ],
  discount: 10,
  percent: true,
  vat: 8,
};
assert.deepEqual(totals(data), {
  sub: 10000000,
  off: 1000000,
  tax: 720000,
  total: 9720000,
});
assert.equal(
  totals({ ...data, discount: 1000000, percent: false }).total,
  9720000,
);
console.log("ARP OK");
