// @vitest-environment node
import { Blob as NodeBlob } from "node:buffer";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, afterAll, it, expect } from "vitest";
let db: PGlite;
beforeAll(async () => {
  db = new PGlite({
    fsBundle: new NodeBlob([
      readFileSync("node_modules/@electric-sql/pglite/dist/pglite.data"),
    ]) as unknown as Blob,
  });
  await db.exec(
    `CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;GRANT USAGE ON SCHEMA auth TO authenticated;CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT '00000000-0000-0000-0000-000000000001'::uuid$$;CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.super',true)='yes'$$;SET test.super='no';CREATE TABLE cart_settings(singleton boolean PRIMARY KEY,enabled boolean);INSERT INTO cart_settings VALUES(true,true);CREATE TABLE club_guest_checkouts(method text,billing_months integer,amount numeric,CONSTRAINT club_guest_checkouts_amount_check CHECK((billing_months=12 AND amount IN(47,87,97,197))OR(billing_months=1 AND method='card' AND amount=7)));`,
  );
  await db.exec(
    readFileSync("supabase/migrations/20261216120000_catalog20.sql", "utf8"),
  );
}, 30000);
afterAll(async () => {
  await db?.close();
});
it("starts disabled and only allows the owner role to toggle the catalog discount", async () => {
  expect(
    (await db.query("select catalog20_enabled from cart_settings")).rows[0],
  ).toEqual({ catalog20_enabled: false });
  await db.exec("SET ROLE anon");
  await expect(
    db.query("select * from admin_catalog20_settings(true)"),
  ).rejects.toThrow("permission denied");
  await db.exec("RESET ROLE;SET ROLE authenticated");
  await expect(
    db.query("select * from admin_catalog20_settings(true)"),
  ).rejects.toThrow("Acesso negado");
  await db.exec("SET test.super='yes'");
  expect(
    (await db.query("select * from admin_catalog20_settings(true)")).rows[0],
  ).toEqual({ enabled: true });
  expect(
    (await db.query("select * from admin_catalog20_settings(false)")).rows[0],
  ).toEqual({ enabled: false });
  await db.exec("RESET ROLE");
});
it("accepts the catalog annual amount and retains the fixed monthly card restriction", async () => {
  await db.exec(
    "INSERT INTO club_guest_checkouts VALUES('card',12,157.60),('pix',12,157.60),('card',1,7),('card',12,97)",
  );
  await expect(
    db.exec("INSERT INTO club_guest_checkouts VALUES('card',1,5.60)"),
  ).rejects.toThrow("check constraint");
  await expect(
    db.exec("INSERT INTO club_guest_checkouts VALUES('pix',1,7)"),
  ).rejects.toThrow("check constraint");
});
