// @vitest-environment node
import {Blob as NodeBlob} from 'node:buffer';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {beforeAll,afterAll,it,expect} from 'vitest';
import {summarizeWordpressTom, type WordpressTomSale, type WordpressTomAllocation} from '../lib/tomWordpressHistory';
let db:PGlite;
beforeAll(async()=>{
 db=new PGlite({fsBundle:new NodeBlob([readFileSync('node_modules/@electric-sql/pglite/dist/pglite.data')]) as unknown as Blob});
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE SCHEMA auth;CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT NULL::uuid$$;
 CREATE FUNCTION has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.admin',true)='yes'$$;SET test.admin='yes';`);
 await db.exec(readFileSync('supabase/migrations/20261202100000_tom_wordpress_history.sql','utf8'));
},30000);
afterAll(async()=>{await db?.close()});
it('imports all 181 unique items once and preserves exact source decimals',async()=>{
 const r=(await db.query<any>('select count(*)::int n,count(distinct order_id)::int orders,min(order_date)::text first,max(order_date)::text last from tom_wordpress_sales')).rows[0];
 expect(r).toEqual({n:181,orders:177,first:'2025-03-09',last:'2026-03-12'});
 expect((await db.query<any>('select amount::text,amount_cents from tom_wordpress_sales where amount=76.224')).rows[0]).toMatchObject({amount:'76.224000',amount_cents:7622});
 expect((await db.query<any>('select count(*)::int n from tom_wordpress_allocations where needs_review')).rows[0].n).toBe(4);
});
it('reconciles all monthly previews with an independent decimal calculation, applying tax once and no marketing',async()=>{
 const sales=(await db.query<WordpressTomSale>(`select item_id,order_id,order_date::text,product_id,product_name,amount_cents::int from tom_wordpress_sales`)).rows;
 const allocations=(await db.query<WordpressTomAllocation>('select * from tom_wordpress_allocations')).rows;
 const monthly=summarizeWordpressTom(sales,allocations);
 expect(monthly).toHaveLength(11);
 expect(monthly.reduce((n,m)=>n+m.commission_cents!,0)).toBe(216817);
 const sql=(await db.query<{month:string;commission:number}>(`with attributed as (
 select to_char(s.order_date,'YYYY-MM') as month_key,round(s.amount_cents::numeric*a.numerator/a.denominator) cents
 from tom_wordpress_sales s join tom_wordpress_allocations a using(product_id) where s.product_id <> '87452'
 ), monthly as (select month_key,sum(cents) cents from attributed group by month_key)
 select month_key as month,round((cents-round(cents*0.07))*0.15)::int commission from monthly order by month_key`)).rows;
 expect(monthly.map(m=>({month:m.month,commission:m.commission_cents}))).toEqual(sql);
});
it('allows superadmins to read but prevents ordinary users and all client writes',async()=>{
 await db.exec("SET ROLE authenticated;SET test.admin='yes'");
 expect((await db.query<any>('select count(*)::int n from tom_wordpress_sales')).rows[0].n).toBe(181);
 await db.exec("SET test.admin='no'");
 expect((await db.query<any>('select count(*)::int n from tom_wordpress_sales')).rows[0].n).toBe(0);
 await expect(db.exec("update tom_wordpress_sales set amount=0")).rejects.toThrow('permission denied');
 await db.exec('RESET ROLE');
});
