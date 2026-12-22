import { NextRequest, NextResponse } from 'next/server';
import { loginLocalUser, setSessionCookie } from '@/lib/localAuth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await loginLocalUser({
      email: String(body.email || ''),
      password: String(body.password || ''),
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || 'Credenciales inválidas.' },
        { status: 401 }
      );
    }

    await setSessionCookie(result.user);
    return NextResponse.json({ user: result.user });
  } catch {
    return NextResponse.json(
      { error: 'Error al iniciar sesión.' },
      { status: 500 }
    );
  }
}
