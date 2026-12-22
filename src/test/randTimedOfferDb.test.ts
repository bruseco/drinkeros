// @vitest-environment node
import { Blob as NodeBlob } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, afterAll, expect, it } from 'vitest';
let db:PGlite;
const visitor='12345678-1234-4234-8234-123456789abc';
beforeAll(async()=>{
 db=new PGlite({fsBundle:new NodeBlob([readFileSync('node_modules/@electric-sql/pglite/dist/pglite.data')]) as unknown as Blob});
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA auth;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT NULL::uuid$$;
 CREATE FUNCTION is_admin(uuid) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
 CREATE FUNCTION is_partner(uuid) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
 CREATE TABLE page_funnel_events(id serial,page_key text,event text,metadata jsonb,created_at timestamptz);
 CREATE TABLE purchases(gateway text,product_type text,status text,amount_paid numeric,metadata jsonb,created_at timestamptz);`);
 await db.exec(readFileSync('supabase/migrations/20261222190000_rand_timed_offer.sql','utf8'));
},30000);
afterAll(async()=>{await db?.close();});
it('starts exactly 20 minutes on the server and never resets for the same visitor',async()=>{
 await db.exec('SET ROLE service_role');
 const q=(await db.query<any>('select * from rand_timed_offer_quote($1,NULL,true)',[visitor])).rows[0];
 expect(Number(q.price)).toBe(197);
 expect(Date.parse(q.expires_at)-Date.parse(q.started_at)).toBe(1200000);
 const again=(await db.query<any>('select * from rand_timed_offer_quote($1,NULL,true)',[visitor])).rows[0];
 expect(again.token).toBe(q.token);expect(again.expires_at).toEqual(q.expires_at);
 await db.exec('RESET ROLE');
});
it('changes to 497 after expiry, both by visitor and checkout token',async()=>{
 await db.query("UPDATE rand_timed_offers SET started_at=clock_timestamp()-interval '21 minutes',expires_at=clock_timestamp()-interval '1 minute' WHERE visitor_id=$1",[visitor]);
 await db.exec('SET ROLE service_role');
 const q=(await db.query<any>('select * from rand_timed_offer_quote($1,NULL,true)',[visitor])).rows[0];
 expect(q.expired).toBe(true);expect(Number(q.price)).toBe(497);
 const checkout=(await db.query<any>('select * from rand_timed_offer_quote(NULL,$1,false)',[q.token])).rows[0];
 expect(Number(checkout.price)).toBe(497);expect(checkout.expires_at).toEqual(q.expires_at);
 await db.exec('RESET ROLE');
});
it('blocks browser roles from changing deadlines or directly invoking the service RPC',async()=>{
 for(const role of ['anon','authenticated']) {
  await db.exec(`SET ROLE ${role}`);
  await expect(db.query('select * from rand_timed_offers')).rejects.toThrow('permission denied');
  await expect(db.query('select * from rand_timed_offer_quote($1,NULL,true)',[visitor])).rejects.toThrow('permission denied');
  await db.exec('RESET ROLE');
 }
});
