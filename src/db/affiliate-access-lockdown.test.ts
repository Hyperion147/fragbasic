import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { expect, test } from "vitest";
import {
  assertConnectedDisposableDatabase,
  resolveDisposableDatabaseTarget,
} from "./disposable-test-db";

const isDbTestConfigured =
  process.env.E2E_DATABASE === "1" ||
  process.env.ACCOUNT_RLS_TEST_DATABASE_URL !== undefined;

const AFFILIATE_TABLES = [
  "affiliate_offers",
  "affiliate_store_settings",
  "outbound_clicks",
] as const;

test.skipIf(!isDbTestConfigured)(
  "affiliate offers, store settings, and outbound clicks stay locked down for anon and authenticated roles",
  async () => {
    const target = resolveDisposableDatabaseTarget(process.env, {
      urlEnvVar: "ACCOUNT_RLS_TEST_DATABASE_URL",
      testLabel: "Affiliate lockdown",
    });
    const client = postgres({ ...target, max: 1, prepare: false });
    const rollback = new Error("Roll back affiliate lockdown fixtures");

    try {
      const [connected] = await client<
        { db: string; addr: string | null; disposableMarker: boolean }[]
      >`
        select
          current_database() as db,
          host(inet_server_addr()) as addr,
          to_regclass('auth.disposable_test_database') is not null as "disposableMarker"
      `;
      assertConnectedDisposableDatabase(connected, target.database, "Affiliate lockdown");

      await expect(
        client.begin(async (sql) => {
          const offerId = randomUUID();
          await sql`
            insert into public.affiliate_offers (
              id, product_type, product_slug, region, store_name, affiliate_url, is_active
            ) values (
              ${offerId}, 'mousepad', 'test-pad', 'IN', 'Headphone Zone',
              'https://www.headphonezone.in/products/test-pad', true
            )
          `;
          await sql`
            insert into public.outbound_clicks (
              offer_id, product_type, product_slug, store_name, country, source_path
            ) values (
              ${offerId}, 'mousepad', 'test-pad', 'Headphone Zone', 'IN', '/mousepads/test-pad'
            )
          `;
          await sql`
            insert into public.affiliate_store_settings (
              store_name, region, currency, affiliate_param_name, affiliate_param_value
            ) values (
              'Headphone Zone', 'IN', 'INR', 'ref', 'fragbasic'
            )
          `;

          for (const table of AFFILIATE_TABLES) {
            const [rls] = await sql<{ relrowsecurity: boolean }[]>`
              select c.relrowsecurity
              from pg_class c
              join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'public' and c.relname = ${table}
            `;
            expect(rls?.relrowsecurity, `${table} RLS`).toBe(true);

            const policies = await sql<{ policyname: string }[]>`
              select policyname from pg_policies
              where schemaname = 'public' and tablename = ${table}
            `;
            expect(policies).toEqual([]);
          }

          const [ownerOffer] = await sql<{ id: string }[]>`
            select id from public.affiliate_offers where id = ${offerId}
          `;
          expect(ownerOffer?.id).toBe(offerId);

          for (const role of ["anon", "authenticated"] as const) {
            await sql`set local role ${sql(role)}`;
            for (const table of AFFILIATE_TABLES) {
              await expect(
                sql.savepoint((sp) => sp`select * from public.${sp(table)} limit 1`),
                `${role} SELECT on public.${table}`,
              ).rejects.toMatchObject({ code: "42501" });
            }
            await expect(
              sql.savepoint(
                (sp) => sp`
                  insert into public.outbound_clicks (
                    offer_id, product_type, product_slug, store_name
                  ) values (
                    ${offerId}, 'mousepad', 'test-pad', 'Evil'
                  )
                `,
              ),
              `${role} INSERT on public.outbound_clicks`,
            ).rejects.toMatchObject({ code: "42501" });
            await expect(
              sql.savepoint(
                (sp) => sp`
                  insert into public.affiliate_offers (
                    product_type, product_slug, region, store_name, affiliate_url
                  ) values (
                    'mousepad', 'test-pad', 'IN', 'Evil', 'https://example.com/x'
                  )
                `,
              ),
              `${role} INSERT on public.affiliate_offers`,
            ).rejects.toMatchObject({ code: "42501" });
            await sql`reset role`;
          }

          throw rollback;
        }),
      ).rejects.toBe(rollback);
    } finally {
      await client.end();
    }
  },
);
