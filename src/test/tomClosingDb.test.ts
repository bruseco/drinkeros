// @vitest-environment node
import {Blob as NodeBlob} from 'node:buffer';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {beforeAll,afterAll,it,expect} from 'vitest';
let db:PGlite;
const allocation={label:'Combo',numerator:30,denominator:100,components:[]};
const report=(month:string)=>({month,carry_months:['2020-08'],net_cents:10000,tom_cents:1500,drinkeros_cents:8500,lines:[{payment_id:'1',original_month:'2020-08',net_cents:10000,refund_cents:0,tax_cents:700,allocation}]});
beforeAll(async()=>{
 db=new PGlite({fsBundle:new NodeBlob([readFileSync('node_modules/@electric-sql/pglite/dist/pglite.data')]) as unknown as Blob});
 await db.exec(`SET timezone='UTC';CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA auth;CREATE TABLE auth.users(id uuid PRIMARY KEY);
 INSERT INTO auth.users VALUES('00000000-0000-0000-0000-000000000001');CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT '00000000-0000-0000-0000-000000000001'::uuid$$;
 CREATE FUNCTION has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.admin',true)='yes'$$;SET test.admin='yes';
 ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated;`);
 await db.exec(readFileSync('supabase/migrations/20261129120000_tom_financial_closings.sql','utf8'));
},30000);
afterAll(async()=>{await db?.close()});
it('stores 15% split, named costs, carries previous unpaid months and locks paid snapshots',async()=>{
 let row=(await db.query<any>('select * from prepare_tom_closing($1,$2,0)',['2020-09-01',JSON.stringify(report('2020-09'))])).rows[0];
 expect(row.report.tom_cents).toBe(1500);
 row=(await db.query<any>("select * from save_tom_closing_cost('2020-09-01','Ferramenta',1000)")).rows[0];
 expect(row.report).toMatchObject({net_cents:9000,tom_cents:1350,drinkeros_cents:7650,extra_costs_cents:1000});
 const paid=(await db.query<any>('select * from mark_tom_closing_paid($1,$2)',['2020-09-01',row.draft_id])).rows[0];
 expect(paid.status).toBe('paid');
 expect((await db.query<any>('select allocation from tom_recognized_payments')).rows[0].allocation).toEqual(allocation);
 await expect(db.query("select * from save_tom_closing_cost('2020-09-01','Outro',1)")).rejects.toThrow('não pode');
 await db.query('select * from mark_tom_closing_paid($1,$2)',['2020-09-01',row.draft_id]);
 expect((await db.query<any>('select revision from tom_closing_state')).rows[0].revision).toBe(2);
});
it('denies direct client writes and unauthorized settlement',async()=>{
 await db.exec("SET ROLE authenticated; SET test.admin='no'");
 await expect(db.query("update tom_financial_closings set status='draft'")).rejects.toThrow('permission denied');
 await expect(db.query("select * from prepare_tom_closing('2020-10-01','{}',0)")).rejects.toThrow('permission denied');
 await expect(db.query("select * from mark_tom_closing_paid('2020-10-01',null)")).rejects.toThrow('Acesso negado');
 await db.exec('RESET ROLE');
});
