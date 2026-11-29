import {it,expect} from 'vitest';
import {allocateTomPayment,calculateTomClosing,type TomAllocation,type TomPayment} from '../../supabase/functions/_shared/tomClosing';
const allocation:TomAllocation={label:'Combo',numerator:30000,denominator:100000,components:[{type:'course',id:'tom',name:'Tom',weight_cents:30000,tom:true},{type:'ebook',id:'other',name:'Outro',weight_cents:70000,tom:false}]};
const payment:TomPayment={payment_id:'1',paid_at:'2026-09-10T15:00:00Z',method:'card',gross_cents:10000,refund_cents:0,fee_cents:1000,status:'approved'};
it('allocates actual sales, fees and refunds proportionally, then gives Tom 15% of his courses net',()=>{
 const p=allocateTomPayment(payment,allocation);
 expect(p).toMatchObject({gross_cents:3000,fee_cents:300,allocation:{payment_gross_cents:10000}});
 expect(calculateTomClosing('2026-09',[p],[])).toMatchObject({gross_cents:3000,tax_cents:210,net_cents:2490,tom_cents:374,drinkeros_cents:2116});
 const refund=allocateTomPayment({...payment,refund_cents:5000,fee_cents:500},allocation);
 expect(refund).toMatchObject({refund_cents:1500,fee_cents:150});
});
it('carries all unpaid earlier sales through November without counting a paid sale again',()=>{
 const p=allocateTomPayment(payment,allocation);
 const report=calculateTomClosing('2026-11',[p],[],['2026-09','2026-10']);
 expect(report.net_cents).toBe(2490);expect(report.tom_cents).toBe(374);
 const balances=[{payment_id:'1',month:'2026-09',net_cents:2490,refund_cents:0,tax_cents:210}];
 expect(calculateTomClosing('2026-12',[p],balances,['2026-09','2026-10','2026-11']).net_cents).toBe(0);
 const refunded=allocateTomPayment({...payment,status:'refunded',refund_cents:10000,fee_cents:0},allocation);
 expect(calculateTomClosing('2026-12',[refunded],balances).net_cents).toBe(-2490);
});
it('rejects missing weights and repeated payments',()=>{
 expect(()=>allocateTomPayment(payment,{...allocation,denominator:0})).toThrow();
 expect(()=>calculateTomClosing('2026-09',[payment,payment],[])).toThrow('duplicado');
});
