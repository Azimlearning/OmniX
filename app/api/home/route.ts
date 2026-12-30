import { NextResponse } from 'next/server';
import { buildShelf } from '@/lib/home/shelf';
import { jobRepository } from '@/lib/repository';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(buildShelf(await jobRepository().list(500)), { headers: { 'Cache-Control': 'no-store' } });
}
