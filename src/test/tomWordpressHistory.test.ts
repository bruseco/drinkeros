import {describe,it,expect} from 'vitest';
import {summarizeWordpressTom, type WordpressTomSale} from '../lib/tomWordpressHistory';
const sale=(id:string,date:string,product='direct',amount=10000):WordpressTomSale=>({item_id:id,order_id:'order-'+id,order_date:date,product_id:product,product_name:product,amount_cents:amount});
const weights=[{product_id:'direct',numerator:1,denominator:1,basis:'avulso',needs_review:false},{product_id:'combo',numerator:1,denominator:4,basis:'rateio',needs_review:true}];
describe('WordPress Tom history',()=>{
 it('keeps months independent and applies 15% only to the attributed combo share',()=>{
  const m=summarizeWordpressTom([sale('1','2025-03-01'),sale('2','2025-04-01','combo')],weights);
  expect(m.map(x=>x.commission_cents)).toEqual([1395,349]);
  expect(m[1].lines[0].allocated_cents).toBe(2500);expect(m[1].needs_review).toBe(true);
 });
 it('does not present a partial commission as a complete monthly amount',()=>{
  const [m]=summarizeWordpressTom([sale('1','2025-03-01'),sale('2','2025-03-02','unknown')],weights);
  expect(m.commission_cents).toBeNull();expect(m.unresolved).toBe(1);
  expect(m.lines[0].commission_cents).toBe(1395);expect(m.lines[1].commission_cents).toBeNull();
 });
 it('excludes Pacote Drinkeros even when the current catalog incorrectly assigns Tom a share',()=>{
  const rows=[sale('1','2025-03-01'),sale('2','2025-03-01','87452',19700),sale('3','2025-04-01','87452',9700)];
  const snapshot=JSON.stringify(rows);
  const m=summarizeWordpressTom(rows,[...weights,{product_id:'87452',numerator:797,denominator:2049,basis:'cadastro atual incorreto',needs_review:true}]);
  expect(m).toHaveLength(1);expect(m[0].commission_cents).toBe(1395);expect(m[0].gross_cents).toBe(10000);expect(m[0].orders).toBe(1);expect(m[0].lines).toHaveLength(1);
  expect(JSON.stringify(rows)).toBe(snapshot);
 });
 it('rejects duplicate source items and invalid monetary values',()=>{
  expect(()=>summarizeWordpressTom([sale('1','2025-03-01'),sale('1','2025-03-01')],weights)).toThrow('repetido');
  expect(()=>summarizeWordpressTom([sale('1','2025-03-01','direct',NaN)],weights)).toThrow('inválida');
 });
});
