import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
// Build only the schema touched by checkout. No network or real account is used.
const db = new PGlite();
const file = name => readFile(new URL('../'+name, import.meta.url),'utf8');
const sql = name => file('supabase/migrations/'+name+'.sql');
try {
  const first = await sql('20260105045539_651e8b84-fe14-4b9b-a800-a47c2506240f');
  const coupons = await sql('20260108160227_54fcf14a-f9bc-4edb-9dca-31877c8b7594');
  const cost = await sql('20260317024002_356b10b5-fd8f-4951-9d18-03b3d6eab40b');
  await db.exec(`CREATE SCHEMA auth;
    CREATE ROLE service_role BYPASSRLS;
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE TABLE auth.users(id uuid PRIMARY KEY);
    INSERT INTO auth.users VALUES ('00000000-0000-4000-8000-000000000001');
    ${first.slice(0,first.indexOf('-- Create delivery_prices'))}
    ALTER TABLE public.products ADD COLUMN is_hidden boolean NOT NULL DEFAULT false;
    ${coupons.slice(coupons.indexOf('CREATE TABLE public.coupons'), coupons.indexOf(');',coupons.indexOf('CREATE TABLE public.coupons'))+2)}
    ${cost.slice(0,cost.indexOf('EXECUTE FUNCTION public.calculate_order_cost();')+'EXECUTE FUNCTION public.calculate_order_cost();'.length)}
    ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
    GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO service_role;`);
  await db.exec(await sql('20261229000100_commit_checkout'));
  await db.exec(await file('tests/checkout-transaction.sql'));
  console.log('PASS: isolated checkout transaction, insert rollback, stock, coupons, grants, pricing, user/status binding');
} catch(e) {
  console.error(e.code,e.message,e.detail,e.where,e.position);
  process.exitCode=1;
} finally { await db.close(); }
