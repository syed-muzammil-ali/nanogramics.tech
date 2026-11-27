import {getPool} from './_db.js';

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return Response.json({ok: false}, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }

  try {
    const db = await getPool();
    await db.query('SELECT 1');
    return Response.json({ok: true}, {headers: {'Cache-Control': 'no-store'}});
  } catch {
    return Response.json({ok: false}, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }
}
