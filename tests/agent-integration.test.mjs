import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {once} from 'node:events';

test('existing website serves the centered agent and saves confirmed enquiries', async () => {
  const tempRoot = path.resolve(tmpdir());
  const dir = await mkdtemp(path.join(tempRoot, 'nanogramics-agent-test-'));
  const port = 44173;
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: {...process.env, PORT: String(port), HOST: '127.0.0.1', AI_PROVIDER: 'demo',
      RECEPTIONIST_DATABASE_URL: '', RECEPTIONIST_SQLITE_DIR: dir,
      RESEND_API_KEY: '', LEAD_NOTIFICATION_EMAIL: '', LEAD_NOTIFICATION_FROM: ''},
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    await Promise.race([
      new Promise((resolve, reject) => {
        child.stdout.on('data', data => { if (String(data).includes('listening on')) resolve(); });
        child.once('exit', code => reject(new Error('Server exited: ' + code)));
        child.once('error', reject);
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Startup timed out')), 10000).unref())
    ]);
    const base = 'http://127.0.0.1:' + port;
    const html = await (await fetch(base)).text();
    assert.match(html, /data-open-agent/);
    assert.match(html, /POS system/);
    assert.equal((await fetch(base + '/agent-widget.js')).status, 200);
    const chat = await fetch(base + '/api/chat', {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({messages: [{role: 'user', content: 'What services do you offer?', time: new Date().toISOString()}]})});
    assert.equal(chat.status, 200);
    assert.ok((await chat.json()).text);
    const lead = {full_name: 'Test Visitor', business_name: '', email: 'visitor@example.com',
      phone: '+923001234567', location: 'Lahore', service: 'POS System Development',
      project_description: 'A retail checkout and inventory system.', budget: '', timeline: ''};
    const submit = confirmed => fetch(base + '/api/leads', {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({confirmed, lead, sessionId: 'test-session', messages: []})});
    assert.equal((await submit(false)).status, 400);
    assert.equal((await submit(true)).status, 201);
    const db = new DatabaseSync(path.join(dir, 'receptionist.sqlite'));
    try { assert.equal(db.prepare('SELECT full_name FROM leads').get().full_name, lead.full_name); }
    finally { db.close(); }
  } finally {
    if (child.exitCode === null) { child.kill(); await once(child, 'exit'); }
    const resolved = path.resolve(dir);
    if (path.dirname(resolved) === tempRoot && path.basename(resolved).startsWith('nanogramics-agent-test-')) {
      await rm(resolved, {recursive: true, force: true});
    }
  }
});
