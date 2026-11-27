import {Pool} from 'pg';

const schema = `
CREATE TABLE IF NOT EXISTS project_inquiries (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  service TEXT NOT NULL,
  meeting_date DATE NOT NULL,
  brief TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'website',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_inquiries_created_at_idx ON project_inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS project_inquiries_service_idx ON project_inquiries (service);
`;

let pool;
let schemaReady;

export async function getPool() {
  if (!process.env.DATABASE_URL) {
    throw Object.assign(new Error('DATABASE_URL is not configured.'), {status: 503});
  }

  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' || process.env.DATABASE_SSL === 'true' ? {rejectUnauthorized: true} : undefined,
      max: 1,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000
    });
  }

  schemaReady ??= initializeInquiryDatabase().catch(error => {
    schemaReady = undefined;
    throw error;
  });
  await schemaReady;
  return pool;
}

async function initializeInquiryDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path TO public');
    await client.query(schema);
    const {rows} = await client.query("SELECT c.relrowsecurity,c.relforcerowsecurity,p.qual,p.with_check FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace LEFT JOIN pg_policies p ON p.schemaname=n.nspname AND p.tablename=c.relname AND p.policyname='project_inquiries_server_only' WHERE n.nspname='public' AND c.relname='project_inquiries'");
    const policy = "current_setting('app.inquiry_access'::text, true) = 'true'::text";
    if (!rows[0]?.relrowsecurity || !rows[0]?.relforcerowsecurity || rows[0]?.qual !== policy || rows[0]?.with_check !== policy) {
      await client.query('ALTER TABLE public.project_inquiries ENABLE ROW LEVEL SECURITY');
      await client.query('ALTER TABLE public.project_inquiries FORCE ROW LEVEL SECURITY');
      await client.query('DROP POLICY IF EXISTS project_inquiries_server_only ON public.project_inquiries');
      await client.query(`CREATE POLICY project_inquiries_server_only ON public.project_inquiries USING (${policy}) WITH CHECK (${policy})`);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function withInquiryDatabase(action) {
  const database = await getPool();
  const client = await database.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path TO public');
    await client.query("SELECT set_config('app.inquiry_access', 'true', true)");
    const result = await action(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export function errorResponse(error) {
  const status = error.status || 500;
  if (status === 500) console.error(error);
  return Response.json(
    {ok: false, error: status === 500 ? 'Server error.' : error.message},
    {status}
  );
}
