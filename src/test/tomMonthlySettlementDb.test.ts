// @vitest-environment node
import {Blob as NodeBlob} from 'node:buffer';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {beforeAll,afterAll,it,expect} from 'vitest';
import {calculateTomClosing,type TomPayment} from '../../supabase/functions/_shared/tomClosing';
let db:PGlite;
const pay=(id:string,date:string,gross:number):TomPayment=>({payment_id:id,paid_at:date,method:'pix',gross_cents:gross,refund_cents:0,fee_cents:100,status:'approved'});
const may=pay('1','2020-05-10T12:00:00Z',10000),june=pay('2','2020-06-10T12:00:00Z',20000);
const list=async()=> (await db.query<any>('select * from tom_financial_closings order by month')).rows;
const items=(rows:any[])=>rows.map(c=>({month:c.month.toISOString().slice(0,10),draft_id:c.draft_id,tom_cents:c.report.tom_cents}));
beforeAll(async()=>{
 db=new PGlite({fsBundle:new NodeBlob([readFileSync('node_modules/@electric-sql/pglite/dist/pglite.data')]) as unknown as Blob});
 await db.exec(`SET timezone='UTC';CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA auth;CREATE TABLE auth.users(id uuid PRIMARY KEY);
 INSERT INTO auth.users VALUES('00000000-0000-0000-0000-000000000001');CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT '00000000-0000-0000-0000-000000000001'::uuid$$;
 CREATE FUNCTION has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.admin',true)='yes'$$;SET test.admin='yes';`);
 await db.exec(readFileSync('supabase/migrations/20261129120000_tom_financial_closings.sql','utf8'));
 for(const [month,report] of [['2020-05',calculateTomClosing('2020-05',[may],[])],['2020-06',calculateTomClosing('2020-06',[may,june],[],['2020-05'])]] as const)
 await db.query('select * from prepare_tom_closing($1,$2,0)',[month+'-01',JSON.stringify(report)]);
 await db.exec(readFileSync('supabase/migrations/20261201130000_tom_monthly_and_bulk_settlement.sql','utf8'));
},30000);
afterAll(async()=>{await db?.close()});
it('converts only the monthly portion of old cumulative drafts without marking them paid',async()=>{
 const rows=await list();expect(rows.map(c=>c.status)).toEqual(['draft','draft']);
 expect(rows.map(c=>c.report.tom_cents)).toEqual([1380,2775]);
 expect(rows[1].report.lines.map((l:any)=>l.payment_id)).toEqual(['2']);
 expect(rows[1].report.carry_months).toEqual([]);
});
it('rejects tampered amounts atomically before any selected month is settled',async()=>{
 const payload=items(await list());payload[1].tom_cents++;
 await expect(db.query('select * from settle_tom_closing_months($1)',[JSON.stringify(payload)])).rejects.toThrow('mudou');
 expect((await list()).every(c=>c.status==='draft')).toBe(true);
 expect((await db.query<any>('select count(*) as count from tom_recognized_payments')).rows[0].count).toBe(0);
});
it('records all selected monthly amounts once and keeps each month paid independently',async()=>{
 const payload=items(await list());await db.query('select * from settle_tom_closing_months($1)',[JSON.stringify(payload)]);
 expect((await list()).map(c=>c.status)).toEqual(['paid','paid']);
 expect((await list()).map(c=>c.report.tom_cents)).toEqual([1380,2775]);
 const rev=(await db.query<any>('select revision from tom_closing_state')).rows[0].revision;
 await db.query('select * from settle_tom_closing_months($1)',[JSON.stringify(payload)]);
 expect((await db.query<any>('select revision from tom_closing_state')).rows[0].revision).toBe(rev);
 expect((await db.query<any>('select count(*) as count from tom_recognized_payments')).rows[0].count).toBe(2);
});
it('does not expose settlement to non-admin users',async()=>{
 await db.exec("SET test.admin='no';SET ROLE authenticated");
 await expect(db.query("select * from settle_tom_closing_months('[]')")).rejects.toThrow('Acesso negado');
 await db.exec("RESET ROLE;SET test.admin='yes'");
});
