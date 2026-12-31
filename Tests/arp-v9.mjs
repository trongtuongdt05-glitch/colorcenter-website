import assert from 'node:assert/strict'
import {routes,clean,pathFor} from '../app/arp/routes.ts'
import {groups,labels} from '../app/arp/menu.ts'
const tabs=groups.flatMap(g=>g.slice(1))
assert.equal(new Set(Object.values(routes)).size,tabs.length)
for(const t of tabs){
 assert.ok(Object.hasOwn(routes,t)&&labels[t])
 assert.equal(clean('?tab='+t+'&job=abc&employee='),pathFor(t)+'?job=abc')
}
assert.equal(clean('?tab=stockout&item=alu&job=abc'),'/arp/xuat-kho?item=alu&job=abc')
assert.equal(clean('?tab=shift&job=abc&pending=1'),'/arp/cham-cong?job=abc&pending=1')
assert.equal(clean('/arp/document?id=abc'),'/arp/document?id=abc')
console.log('V9 routes',tabs.length,'OK')
