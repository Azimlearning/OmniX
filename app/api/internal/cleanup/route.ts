import { del, list } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { STAGED_PREFIX } from '@/lib/pdf/staged';
import { VISITOR_PREFIX } from '@/lib/visitor';

export const maxDuration = 300;

const KEEP_MS = 24 * 60 * 60 * 1000;

/** Run once a day by Vercel (vercel.json). Removes visitors' files and uploads nobody finished with. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  if (process.env.OMNIX_STORAGE_MODE !== 'blob') return NextResponse.json({ removed: 0 });

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const oldest = Date.now() - KEEP_MS;
  let removed = 0;
  for (const prefix of [VISITOR_PREFIX, STAGED_PREFIX]) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000, token });
      const old = page.blobs.filter((blob) => blob.uploadedAt.getTime() < oldest).map((blob) => blob.pathname);
      if (old.length) await del(old, { token });
      removed += old.length;
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
  return NextResponse.json({ removed });
}
