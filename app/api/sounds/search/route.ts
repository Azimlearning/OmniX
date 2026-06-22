import { NextRequest, NextResponse } from 'next/server';

// OpenCut's sound library backs onto Freesound, which OmniX doesn't integrate with (no
// API key, no scope for it in P3-UI Stage A). Stub keeps the sounds panel functional —
// search/infinite-scroll just resolve to an empty, terminal page instead of erroring.
export async function GET(_req: NextRequest) {
  return NextResponse.json({ results: [], next: null, count: 0 });
}
