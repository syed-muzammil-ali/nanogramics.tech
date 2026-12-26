import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import {loadEnvFile} from './load-env.mjs';

await loadEnvFile(new URL('../.env.local', import.meta.url));
if (!process.env.RECEPTIONIST_DATABASE_URL) {
  throw new Error('Set RECEPTIONIST_DATABASE_URL before initializing the agent database.');
}
const pool = new Pool({connectionString: process.env.RECEPTIONIST_DATABASE_URL});
try {
  await pool.query(await readFile(new URL('../receptionist/schema.sql', import.meta.url), 'utf8'));
  console.log('Receptionist database schema is ready.');
} finally {
  await pool.end();
}
