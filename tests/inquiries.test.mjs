import assert from 'node:assert/strict';
import {test, mock} from 'node:test';
import {Pool} from 'pg';
import {POST} from '../api/inquiries.js';

process.env.DATABASE_URL = 'postgres://test:test@localhost/test';
let inserts = [];
let schemaAttempts = 0;
const query = mock.method(Pool.prototype, 'connect', async () => ({query: async (sql, values) => {
  if (sql.includes('CREATE TABLE')) {
    if (++schemaAttempts === 1) throw Object.assign(new Error('Temporary outage'), {status: 503});
    return {};
  }
  if (sql.includes('FROM pg_class')) return {rows: []};
  if (sql.includes('INSERT INTO project_inquiries')) {
    inserts.push({sql, values});
    return {rows: [{id: '42', created_at: '2026-10-09T00:00:00Z'}]};
  }
  return {rows: []};
}, release() {}}));
const valid = {name: ' Test User ', email: 'TEST@example.com', service: 'Website development', meetingDate: '2026-11-10', brief: ' Build a website '};
const post = body => POST(new Request('http://localhost/api/inquiries', {method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body)}));

test('inquiry validation, database recovery and confirmed persistence', async () => {
  for (const input of [null, [], {}, {...valid, meetingDate: '2026-02-30'}, {...valid, service: 'invalid'}]) {
    assert.equal((await post(input)).status, 422);
  }
  assert.equal((await post('{')).status, 400);
  assert.equal((await post('x'.repeat(16385))).status, 413);
  assert.equal(query.mock.callCount(), 0, 'invalid input must never access database');
  assert.equal((await post(valid)).status, 503);
  const response = await post(valid);
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {ok: true, inquiryId: '42', createdAt: '2026-10-09T00:00:00Z'});
  assert.equal(schemaAttempts, 2, 'schema initialization retries after a transient outage');
  assert.equal(inserts.length, 1);
  assert.deepEqual(inserts[0].values, ['Test User', 'test@example.com', 'Website development', '2026-11-10', 'Build a website']);
  assert.match(inserts[0].sql, /VALUES \(\$1, \$2, \$3, \$4, \$5\)/);
  mock.restoreAll();
});
