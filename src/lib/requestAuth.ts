import { NextRequest } from 'next/server';
import { getLocalSessionUser } from './localAuth';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

export interface RequestAuth {
  userId: string;
  accessToken?: string;
}

export async function getRequestAuth(
  req: NextRequest
): Promise<RequestAuth | null> {
  if (isSupabaseConfigured()) {
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!token) return null;

    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return { userId: data.user.id, accessToken: token };
  }

  const localUser = await getLocalSessionUser();
  if (!localUser) return null;
  return { userId: localUser.id };
}
