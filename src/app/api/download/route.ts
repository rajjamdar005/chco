import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import { incrementDownloadCount, normalizeDownloadSource } from '@/lib/download-counter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DMG_FILENAME = 'MacPet-0.1.0.dmg';
const DMG_PATH = path.join(process.cwd(), 'storage', DMG_FILENAME);

function isPrefetchRequest(request: NextRequest): boolean {
  const purpose =
    request.headers.get('sec-purpose') ??
    request.headers.get('purpose') ??
    request.headers.get('x-purpose') ??
    '';
  return (
    purpose.toLowerCase().includes('prefetch') ||
    request.headers.has('next-router-prefetch')
  );
}

function buildHeaders(byteLength: number): HeadersInit {
  return {
    'Content-Type': 'application/x-apple-diskimage',
    'Content-Disposition': `attachment; filename="${DMG_FILENAME}"`,
    'Content-Length': String(byteLength),
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
  };
}

export async function HEAD() {
  const stat = await fs.stat(DMG_PATH);
  return new Response(null, { status: 200, headers: buildHeaders(stat.size) });
}

export async function GET(request: NextRequest) {
  const fileBuffer = await fs.readFile(DMG_PATH);

  if (!isPrefetchRequest(request)) {
    const source = normalizeDownloadSource(request.nextUrl.searchParams.get('source'));
    try {
      await incrementDownloadCount(source);
    } catch (error) {
      console.error('Failed to increment download count:', error);
    }
  }

  return new Response(fileBuffer, {
    status: 200,
    headers: buildHeaders(fileBuffer.byteLength),
  });
}
