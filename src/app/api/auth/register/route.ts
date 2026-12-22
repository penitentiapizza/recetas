import { NextRequest, NextResponse } from 'next/server';
import { registerLocalUser, setSessionCookie } from '@/lib/localAuth';
import { seedRecipesForUser } from '@/lib/recipeStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await registerLocalUser({
      name: String(body.name || ''),
      email: String(body.email || ''),
      password: String(body.password || ''),
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || 'No se pudo completar el registro.' },
        { status: 400 }
      );
    }

    await setSessionCookie(result.user);
    await seedRecipesForUser(result.user.id);

    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Error al registrar usuario.' },
      { status: 500 }
    );
  }
}
