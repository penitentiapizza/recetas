import { NextResponse } from 'next/server';
import { getLocalSessionUser } from '@/lib/localAuth';
import { isSupabaseConfigured } from '@/lib/supabase';

export async function GET() {
  const supabaseEnabled = isSupabaseConfigured();
  if (supabaseEnabled) {
    return NextResponse.json({ user: null, supabaseEnabled: true });
  }
  const user = await getLocalSessionUser();
  return NextResponse.json({ user, supabaseEnabled: false });
}
