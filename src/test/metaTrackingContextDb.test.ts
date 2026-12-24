// @vitest-environment node
import { Blob as NodeBlob } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
it('restricts browser context to the service role and preserves the original context on repeated saves',async()=>{
 const db=new PGlite({fsBundle:new NodeBlob([readFileSync('node_modules/@electric-sql/pglite/dist/pglite.data')]) as unknown as Blob});
 try{
 await db.exec('CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;');
 await db.exec(readFileSync('supabase/migrations/20261224120000_payment_tracking_contexts.sql','utf8'));
 for(const role of ['anon','authenticated']){await db.exec(`SET ROLE ${role}`);await expect(db.query('SELECT * FROM payment_tracking_contexts')).rejects.toThrow('permission denied');await expect(db.query("INSERT INTO payment_tracking_contexts(reference,source_url) VALUES('attack','https://drinkeros.com')")).rejects.toThrow('permission denied');await db.exec('RESET ROLE');}
 await db.exec('SET ROLE service_role');
 await db.query("INSERT INTO payment_tracking_contexts(reference,source_url,fbc) VALUES('ref','https://drinkeros.com/rand','original') ON CONFLICT(reference) DO NOTHING");
 await db.query("INSERT INTO payment_tracking_contexts(reference,source_url,fbc) VALUES('ref','https://drinkeros.com/rand','replacement') ON CONFLICT(reference) DO NOTHING");
 const row=(await db.query<any>('SELECT fbc,extract(epoch from expires_at-created_at) as ttl FROM payment_tracking_contexts')).rows[0];expect(row.fbc).toBe('original');expect(Number(row.ttl)).toBe(604800);
 await db.exec('RESET ROLE');
 }finally{await db.close();}
},30000);
