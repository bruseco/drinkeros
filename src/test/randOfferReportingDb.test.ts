// @vitest-environment node
import { Blob as NodeBlob } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, afterAll, expect, it } from 'vitest';
let db:PGlite;
beforeAll(async()=>{
 db=new PGlite({fsBundle:new NodeBlob([readFileSync('node_modules/@electric-sql/pglite/dist/pglite.data')]) as unknown as Blob});
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE SCHEMA auth;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT NULL::uuid$$;
 CREATE FUNCTION is_admin(uuid) RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.admin',true)='yes'$$;
 CREATE FUNCTION is_partner(uuid) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
 CREATE TABLE page_funnel_events(id serial,page_key text,event text,metadata jsonb,created_at timestamptz);
 CREATE TABLE purchases(gateway text,product_type text,status text,amount_paid numeric,metadata jsonb,created_at timestamptz);
 SET test.admin='yes';`);
 await db.exec(readFileSync('supabase/migrations/20261222170000_rand_offer_experiment_reporting.sql','utf8'));
 for (const [visitor,variant] of [['v1','a'],['v2','b'],['v3','b']]) {
  const meta=JSON.stringify({rand_experiment:'rand-offer-v1',rand_variant:variant,rand_visitor:visitor});
  await db.query(`INSERT INTO page_funnel_events(page_key,event,metadata,created_at) VALUES('rand','pageview',$1,'2026-12-22'),('rand','pageview',$1,'2026-12-23'),('rand','offer_1_revealed',$1,'2026-12-23'),('rand','checkout_2_started',$1,'2026-12-23')`,[meta]);
  for(const status of ['approved','approved','pending']) await db.query(`INSERT INTO purchases VALUES('mercado_pago','combo',$1,197,$2,'2026-12-24')`,[status,meta]);
 }
},30000);
afterAll(async()=>{await db?.close();});
it('counts unique visitors, coupon checkouts and approved buyers rather than payments or visits',async()=>{
 expect((await db.query('SELECT * FROM get_rand_offer_experiment()')).rows).toEqual([
 {variant:'a',visitors:1,opened_offer:1,clicked_checkout:1,buyers:1},
 {variant:'b',visitors:2,opened_offer:2,clicked_checkout:2,buyers:2}]);
});
it('uses the first exposure cohort and an exclusive end date',async()=>{
 expect((await db.query("SELECT * FROM get_rand_offer_experiment('2026-12-23',NULL)")).rows).toEqual([]);
 const rows=(await db.query<{buyers:number}>("SELECT * FROM get_rand_offer_experiment(NULL,'2026-12-24')")).rows;
 expect(rows.map(r=>r.buyers)).toEqual([0,0]);
});
it('rejects anonymous and non-admin readers',async()=>{
 await db.exec('SET ROLE anon');await expect(db.query('SELECT * FROM get_rand_offer_experiment()')).rejects.toThrow('permission denied');
 await db.exec("RESET ROLE;SET test.admin='no';SET ROLE authenticated");await expect(db.query('SELECT * FROM get_rand_offer_experiment()')).rejects.toThrow('Acesso restrito');
 await db.exec("RESET ROLE;SET test.admin='yes'");
});
