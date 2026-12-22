import { NextRequest, NextResponse } from 'next/server';
import { createRecipe, listRecipes } from '@/lib/recipeStore';
import { getRequestAuth } from '@/lib/requestAuth';
import { Recipe } from '@/types/recipe';

export async function GET(req: NextRequest) {
  try {
    const auth = await getRequestAuth(req);
    if (!auth) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const result = await listRecipes(auth.userId, auth.accessToken);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: 'Error al cargar las recetas' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getRequestAuth(req);
    if (!auth) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const body = await req.json();
    const newRecipe: Recipe = {
      id: body.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: auth.userId,
      title: String(body.title || 'Receta sin título'),
      imageUrl: String(body.imageUrl || '/images/carbonara.jpg'),
      sourceUrl: String(body.sourceUrl || ''),
      platform: body.platform || 'manual',
      author: body.author || undefined,
      category: body.category || 'Almuerzo y Cena',
      prepTime: body.prepTime || undefined,
      servings: body.servings || undefined,
      ingredients: Array.isArray(body.ingredients) ? body.ingredients : [],
      steps: Array.isArray(body.steps) ? body.steps : [],
      shoppingList: Array.isArray(body.shoppingList) ? body.shoppingList : [],
      notes: body.notes || undefined,
      createdAt: new Date().toISOString(),
    };

    const saved = await createRecipe(newRecipe, auth.userId, auth.accessToken);
    return NextResponse.json({ recipe: saved }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'No se pudo guardar la receta' },
      { status: 500 }
    );
  }
}
