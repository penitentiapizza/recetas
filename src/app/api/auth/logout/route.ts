import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/localAuth';

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
