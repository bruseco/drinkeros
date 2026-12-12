// @vitest-environment node
import { Blob as NodeBlob } from "node:buffer";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, afterAll, it, expect } from "vitest";
let db: PGlite;
const user = "00000000-0000-0000-0000-000000000010";
const product = "00000000-0000-0000-0000-000000000020";
const ebook = "00000000-0000-0000-0000-000000000021";
const combo = "00000000-0000-0000-0000-000000000022";
const lines = [
  { id: product, type: "course", slug: "a", name: "A", amount_cents: 1000 },
  { id: ebook, type: "ebook", slug: "b", name: "B", amount_cents: 2000 },
];
beforeAll(async () => {
  db = new PGlite({
    fsBundle: new NodeBlob([
      readFileSync("node_modules/@electric-sql/pglite/dist/pglite.data"),
    ]) as unknown as Blob,
  });
  await db.exec(`
    SET timezone='UTC';
    CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY);
    INSERT INTO auth.users VALUES('${user}');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT coalesce(nullif(current_setting('test.uid',true),''),'${user}')::uuid $$;
    CREATE FUNCTION is_admin(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin',true)='yes' $$;
    CREATE FUNCTION is_partner(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    SET test.admin='yes';
    CREATE TABLE profiles(user_id uuid,full_name text,email text,phone text);
    CREATE TABLE partner_products(user_id uuid,product_type text,product_id uuid);
    CREATE TABLE vip_payments(id uuid,user_id uuid,amount numeric,currency text,status text,payment_method text,
      paid_at timestamptz,created_at timestamptz,refunded_at timestamptz,metadata jsonb,
      stripe_invoice_id text,stripe_payment_intent_id text,stripe_subscription_id text);
    CREATE TABLE purchases(id uuid,user_id uuid,product_id text,product_name text,product_type text,
      amount_paid numeric,currency text,status text,gateway text,transaction_id text,metadata jsonb,
      created_at timestamptz,updated_at timestamptz);
    CREATE TABLE courses(id uuid,name text,price numeric);
    CREATE TABLE ebooks(LIKE courses);CREATE TABLE combos(LIKE courses);CREATE TABLE packages(LIKE courses);
    CREATE TABLE user_courses(id uuid,user_id uuid,course_id uuid,amount numeric,currency text,source text,
      purchased_at timestamptz,refunded_at timestamptz,mercadopago_payment_id text,stripe_payment_intent_id text,stripe_session_id text);
    CREATE TABLE user_ebooks(LIKE user_courses);ALTER TABLE user_ebooks RENAME course_id TO ebook_id;
    CREATE TABLE user_combos(LIKE user_courses);ALTER TABLE user_combos RENAME course_id TO combo_id;
    CREATE TABLE user_packages(LIKE user_courses);ALTER TABLE user_packages RENAME course_id TO package_id;
    CREATE TABLE combo_courses(combo_id uuid,course_id uuid);
    CREATE TABLE combo_ebooks(combo_id uuid,ebook_id uuid);
    CREATE TABLE course_packages(course_id uuid,package_id uuid);
    INSERT INTO profiles VALUES('${user}','Buyer','buyer@example.com',null);

 ALTER TABLE purchases ALTER id SET DEFAULT gen_random_uuid();
 ALTER TABLE purchases ADD CONSTRAINT unique_payment UNIQUE(gateway,transaction_id);
 ALTER TABLE purchases ALTER created_at SET DEFAULT now();
 ALTER TABLE purchases ALTER updated_at SET DEFAULT now();
 GRANT USAGE ON SCHEMA auth TO authenticated;
 CREATE TABLE user_lifetime_access(user_id uuid);
 CREATE TABLE combo_calls(id uuid,payment text);
 CREATE FUNCTION public.grant_combo_access(uuid,uuid,text,numeric,text,text) RETURNS uuid LANGUAGE plpgsql AS $$ BEGIN INSERT INTO combo_calls VALUES($2,$3); RETURN $2; END $$;
 `);
  for (const [table, fk] of [
    ["user_courses", "course_id"],
    ["user_ebooks", "ebook_id"],
    ["user_combos", "combo_id"],
    ["user_packages", "package_id"],
  ])
    await db.exec(
      `ALTER TABLE ${table} ALTER id SET DEFAULT gen_random_uuid();ALTER TABLE ${table} ADD COLUMN expires_at timestamptz;ALTER TABLE ${table} ADD COLUMN refund_amount numeric;ALTER TABLE ${table} ADD COLUMN refund_id text;ALTER TABLE ${table} ADD CONSTRAINT unique_${table} UNIQUE(user_id,${fk});`,
    );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261212120000_multi_product_cart.sql",
      "utf8",
    ),
  );
  await db.query(`INSERT INTO courses VALUES($1,'A',10)`, [product]);
  await db.query(`INSERT INTO ebooks VALUES($1,'B',20)`, [ebook]);
}, 30000);
afterAll(async () => {
  await db?.close();
});
async function create(request: string, items = lines) {
  return (
    await db.query<{ id: string }>(
      `select create_cart_order($1,$2,'quote',$3)::text id`,
      [user, request, JSON.stringify(items)],
    )
  ).rows[0].id;
}
it("creates once, refuses reused keys with changed amounts and grants a single charge atomically", async () => {
  const key = "00000000-0000-0000-0000-000000000030";
  const id = await create(key);
  expect(await create(key)).toBe(id);
  await expect(create(key, [{ ...lines[0], amount_cents: 1 }])).rejects.toThrow(
    "already used",
  );
  await expect(
    db.query(`select fulfill_cart_order($1,'123',1,now())`, [id]),
  ).rejects.toThrow("Invalid cart payment");
  expect(
    (await db.query("select count(*)::int n from user_courses")).rows[0],
  ).toEqual({ n: 0 });
  await db.query(`select fulfill_cart_order($1,'123',3000,now())`, [id]);
  await db.query(`select fulfill_cart_order($1,'123',3000,now())`, [id]);
  expect(
    (
      await db.query(
        "select count(*)::int n,sum(amount_paid)::float8 total from purchases",
      )
    ).rows[0],
  ).toEqual({ n: 1, total: 30 });
  expect(
    (await db.query("select expires_at from user_ebooks")).rows[0],
  ).toEqual({ expires_at: null });
  await expect(
    db.query(`select fulfill_cart_order($1,'456',3000,now())`, [id]),
  ).rejects.toThrow("another payment");
  const rows = (await db.query("select * from admin_orders()")).rows;
  expect(rows).toHaveLength(2);
  expect(rows.reduce((n: number, r: any) => n + Number(r.amount), 0)).toBe(30);
  for (const r of rows as any[])
    expect(
      (await db.query(`select * from nibo_get_order($1)`, [r.id])).rows,
    ).toHaveLength(1);
  expect(
    (
      await db.query(
        "select * from nibo_get_order('course:'||(select id::text from user_courses limit 1))",
      )
    ).rows,
  ).toHaveLength(0);
});
it("uses the service-only combo grant and rolls back all access on a failed line", async () => {
  const id = await create("00000000-0000-0000-0000-000000000031", [
    { ...lines[0], type: "combo", id: combo },
  ]);
  await db.query(`select fulfill_cart_order($1,'789',1000,now())`, [id]);
  expect((await db.query("select * from combo_calls")).rows).toEqual([
    { id: combo, payment: "789" },
  ]);
  const other = await create("00000000-0000-0000-0000-000000000032");
  await expect(
    db.query(`select fulfill_cart_order($1,'123',3000,now())`, [other]),
  ).rejects.toThrow();
  expect(
    (await db.query(`select status from cart_orders where id=$1`, [other]))
      .rows[0],
  ).toEqual({ status: "pending" });
});
it("blocks customer mutations and cross-user visibility", async () => {
  const check = (
    await db.query(
      `select has_function_privilege('authenticated','public.fulfill_cart_order(uuid,text,bigint,timestamptz)','execute') can,has_table_privilege('authenticated','public.cart_orders','insert') ins`,
    )
  ).rows[0];
  expect(check).toEqual({ can: false, ins: false });
  await db.exec(
    `SET ROLE authenticated;SET test.uid='00000000-0000-0000-0000-000000000099';`,
  );
  expect(
    (await db.query("select count(*)::int n from cart_orders")).rows[0],
  ).toEqual({ n: 0 });
  await expect(db.query("delete from cart_orders")).rejects.toThrow(
    "permission denied",
  );
  await db.exec("RESET ROLE");
});

it('keeps the net report total exact after a partial refund and stops new invoice sync',async()=>{
 await db.query("update cart_orders set refund_cents=1 where payment_id='123'");
 const net=(await db.query("select sum(amount)::float8 total from admin_orders() where external_ref='123'")).rows[0];
 expect(net).toEqual({total:29.99});
 const lines=(await db.query<{id:string}>("select id from cart_order_items where order_id=(select id from cart_orders where payment_id='123')")).rows;
 for(const line of lines)expect((await db.query('select * from nibo_get_order($1)',['cartline:'+line.id])).rows).toHaveLength(0);
});

it('records an early refund without granting unpaid/refunded access',async()=>{
 const id=await create('00000000-0000-0000-0000-000000000033');
 await db.query("select record_cart_refund($1,'999',3000,now())",[id]);
 expect((await db.query("select sum(amount)::float8 total from admin_orders() where external_ref='999'")).rows[0]).toEqual({total:0});
 expect((await db.query("select count(*)::int n from user_courses where mercadopago_payment_id='999'")).rows[0]).toEqual({n:0});
});
