import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POS_SCHEMA, PLATFORM_SCHEMA, TENANT_DATA_TABLES, PLATFORM_DATA_TABLES, enforceRls
} from '../api/pos.js';

const tableNames = schema => [...schema.matchAll(/CREATE TABLE IF NOT EXISTS\s+(\w+)/g)].map(match => match[1]);

test('RLS table lists cover every POS and platform table', () => {
  assert.deepEqual([...TENANT_DATA_TABLES].sort(), tableNames(POS_SCHEMA).sort());
  assert.deepEqual([...PLATFORM_DATA_TABLES].sort(), tableNames(PLATFORM_SCHEMA).sort());
});

test('RLS enables and forces a tenant policy with both read and write checks', async () => {
  const calls = [];
  const client = {query: async (sql, params) => {
    calls.push({sql, params});
    if (sql.includes('FROM unnest')) return {rows: [{table_name:'pos_products',table_exists:true,rls_enabled:false,rls_forced:false,qual:null,with_check:null}]};
    return {rows: []};
  }};
  await enforceRls(client, 'tenant_a', ['pos_products'], 'company_tenant_isolation', 'app.company_id', 'company-a');
  assert.match(calls[1].sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(calls[2].sql, /FORCE ROW LEVEL SECURITY/);
  assert.match(calls[3].sql, /DROP POLICY/);
  assert.match(calls[4].sql, /CREATE POLICY/);
  assert.match(calls[4].sql, /USING .*WITH CHECK/s);
  assert.match(calls[4].sql, /current_setting\('app\.company_id'/);
  assert.deepEqual(calls[4].params, undefined);
});

test('RLS migration stops when a required table is missing', async () => {
  const client = {query: async () => ({rows: [{table_name:'pos_products',table_exists:false,rls_enabled:false,rls_forced:false,qual:null,with_check:null}]})};
  await assert.rejects(enforceRls(client, 'tenant_a', ['pos_products'], 'company_tenant_isolation', 'app.company_id', 'company-a'), /Required database table tenant_a\.pos_products is missing/);
});
