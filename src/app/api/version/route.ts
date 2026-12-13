import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Identifies the build that is currently serving. Changes on every deployment.
const buildId =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.NEXT_PUBLIC_BUILD_ID ||
  'local';

export function GET() {
  return NextResponse.json(
    { id: buildId },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } },
  );
}
