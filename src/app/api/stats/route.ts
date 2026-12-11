import type { NextRequest } from 'next/server';
import { getDownloadStats } from '@/lib/download-counter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.STATS_SECRET?.trim();
  if (!secret) return true;

  const querySecret = request.nextUrl.searchParams.get('secret');
  const authHeader = request.headers.get('authorization');
  const bearerSecret = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  return querySecret === secret || bearerSecret === secret;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return Response.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const stats = await getDownloadStats();
  return Response.json(
    {
      artifact: 'MacPet-0.1.0.dmg',
      downloads: {
        total: stats.total,
        bySource: stats.bySource,
      },
      persistent: stats.persistent,
      storage: stats.storage,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
