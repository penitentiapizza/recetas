import { NextRequest, NextResponse } from 'next/server';
import { deleteRecipe, updateRecipe } from '@/lib/recipeStore';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const patch = await req.json();
    const updated = await updateRecipe(id, patch);

    if (!updated) {
      return NextResponse.json({ error: 'Receta no encontrada' }, { status: 404 });
    }
    return NextResponse.json({ recipe: updated });
  } catch {
    return NextResponse.json(
      { error: 'No se pudo actualizar la receta' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteRecipe(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Receta no encontrada' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: 'No se pudo eliminar la receta' },
      { status: 500 }
    );
  }
}
