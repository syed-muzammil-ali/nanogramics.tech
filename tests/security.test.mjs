import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertLoginNotLocked,
  assertNoLockedLogin,
  clearLoginFailures,
  clearLoginFailuresWithClient,
  cookieToken,
  loginAttemptKeys,
  originAllowed,
  recordLoginFailure,
  persistLoginFailure,
  sessionCookie,
  splitLoginResult
} from '../api/pos.js';
import {POST as posPost} from '../api/pos.js';

test('session cookie is HttpOnly, strict same-site and unavailable to browser JavaScript', () => {
  const cookie = sessionCookie('ng_pos_session', 'signed-token');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.match(cookie, /Path=\//);
  assert.match(cookie, /Max-Age=43200/);
});

test('login response separates the cookie credential from the browser-visible user object', () => {
  const {token, user} = splitLoginResult({username: 'cashier', role: 'cashier', token: 'signed-token'});
  assert.equal(token, 'signed-token');
  assert.deepEqual(user, {username: 'cashier', role: 'cashier'});
  assert.equal(JSON.stringify(user).includes(token), false);
});

test('cookie parser only reads the requested session cookie', () => {
  const req = new Request('https://nanogramics-tech.vercel.app/api/pos', {
    headers: {cookie: 'other=ignored; ng_pos_session=abc.def'}
  });
  assert.equal(cookieToken(req, 'ng_pos_session'), 'abc.def');
  assert.equal(cookieToken(req, 'ng_admin_session'), '');
});

test('API origin check rejects missing and cross-origin requests', () => {
  const missing = new Request('https://nanogramics-tech.vercel.app/api/pos', {method: 'POST'});
  const cross = new Request('https://nanogramics-tech.vercel.app/api/pos', {
    method: 'POST', headers: {origin: 'https://attacker.example'}
  });
  const same = new Request('https://nanogramics-tech.vercel.app/api/pos', {
    method: 'POST', headers: {origin: 'https://nanogramics-tech.vercel.app'}
  });
  assert.equal(originAllowed(missing), false);
  assert.equal(originAllowed(cross), false);
  assert.equal(originAllowed(same), true);
});

test('POS API rejects cross-origin requests before reading credentials or the database', async () => {
  const response = await posPost(new Request('https://nanogramics-tech.vercel.app/api/pos', {
    method: 'POST',
    headers: {'content-type': 'application/json', origin: 'https://attacker.example'},
    body: JSON.stringify({channel: 'platform:admin:overview'})
  }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'Request origin rejected.');
});

test('login throttling keys separate users and companies and lock after repeated failures', async () => {
  const req = new Request('https://nanogramics-tech.vercel.app/api/pos', {
    method: 'POST', headers: {origin: 'https://nanogramics-tech.vercel.app', 'x-forwarded-for': '203.0.113.9'}
  });
  const alpha = loginAttemptKeys(req, 'db:user:authenticate', ['cashier', 'bad', 'Alpha']);
  const beta = loginAttemptKeys(req, 'db:user:authenticate', ['cashier', 'bad', 'Beta']);
  assert.equal(alpha.length, 2);
  assert.notEqual(alpha[0].key, beta[0].key);
  assert.equal(alpha[0].limit, 8);
  assert.equal(alpha[1].limit, 40);

  const lockedDb = {query: async () => ({rows: [{key: alpha[0].key}]})};
  await assert.rejects(assertNoLockedLogin(lockedDb, alpha), error => error.status === 429);
});

test('failed-login state is persisted and cleared with parameterized queries', async () => {
  const calls = [];
  const database = {query: async (sql, params) => { calls.push({sql, params}); return {rows: []}; }};
  const keys = [{key: 'account-hash', limit: 8}];
  await persistLoginFailure(database, keys);
  await clearLoginFailuresWithClient(database, keys);
  assert.equal(calls.length, 2);
  assert.match(calls[0].sql, /ON CONFLICT/);
  assert.deepEqual(calls[0].params, ['account-hash', 8]);
  assert.match(calls[1].sql, /DELETE FROM pos_login_attempts/);
  assert.deepEqual(calls[1].params, [['account-hash']]);
});
