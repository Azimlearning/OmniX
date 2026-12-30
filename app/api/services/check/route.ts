import { NextRequest, NextResponse } from 'next/server';
import { checkService, isServiceId } from '@/lib/providers/service-check';
import { apiCallLedger } from '@/lib/repository/ledger';
import { isVisitor } from '@/lib/visitor';

export const maxDuration = 300;

/** Makes one small paid request, for the owner only, and says plainly whether it worked. */
export async function POST(req: NextRequest) {
  if (await isVisitor()) return NextResponse.json({ error: 'This is only available to the owner of this site.' }, { status: 403 });
  const id = ((await req.json().catch(() => null)) as { service?: unknown } | null)?.service;
  if (!isServiceId(id)) return NextResponse.json({ error: 'Unknown service' }, { status: 400 });
  const record = apiCallLedger(null, 'service.check');
  try {
    const { provider, costEstimate } = await checkService(id);
    await record({ provider, success: true, costEstimate });
    return NextResponse.json({ ok: true, costEstimate });
  } catch (error) {
    await record({ provider: id, success: false });
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
}
