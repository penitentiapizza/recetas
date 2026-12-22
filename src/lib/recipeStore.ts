import fs from 'fs/promises';
import path from 'path';
import { Recipe } from '@/types/recipe';
import { getSupabaseClientForToken, isSupabaseConfigured } from './supabase';
import { SEED_RECIPES } from './seedRecipes';

const DATA_DIR = path.join(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'recipes.json');

interface DbRow {
  id: string;
  user_id?: string;
  title: string;
  image_url: string;
  source_url: string;
  platform: Recipe['platform'];
  author: string | null;
  category: Recipe['category'];
  prep_time: string | null;
  servings: string | null;
  ingredients: Recipe['ingredients'];
  steps: Recipe['steps'];
  shopping_list: Recipe['shoppingList'];
  notes: string | null;
  created_at: string;
}

function rowToRecipe(row: DbRow): Recipe {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    imageUrl: row.image_url,
    sourceUrl: row.source_url,
    platform: row.platform,
    author: row.author ?? undefined,
    category: row.category,
    prepTime: row.prep_time ?? undefined,
    servings: row.servings ?? undefined,
    ingredients: row.ingredients ?? [],
    steps: row.steps ?? [],
    shoppingList: row.shopping_list ?? [],
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function recipeToRow(recipe: Recipe, userId: string): DbRow {
  return {
    id: recipe.id,
    user_id: userId,
    title: recipe.title,
    image_url: recipe.imageUrl,
    source_url: recipe.sourceUrl,
    platform: recipe.platform,
    author: recipe.author ?? null,
    category: recipe.category,
    prep_time: recipe.prepTime ?? null,
    servings: recipe.servings ?? null,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    shopping_list: recipe.shoppingList,
    notes: recipe.notes ?? null,
    created_at: recipe.createdAt,
  };
}

async function readLocalRecipes(): Promise<Recipe[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, '[]', 'utf-8');
    return [];
  }
  return [];
}

async function writeLocalRecipes(recipes: Recipe[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(recipes, null, 2), 'utf-8');
}

export async function seedRecipesForUser(
  userId: string,
  accessToken?: string
): Promise<void> {
  const supabase = getSupabaseClientForToken(accessToken);
  if (supabase) {
    const rows = SEED_RECIPES.map((r) =>
      recipeToRow({ ...r, id: `${r.id}-${userId.slice(0, 8)}` }, userId)
    );
    await supabase.from('recipes').insert(rows);
    return;
  }

  const existing = await readLocalRecipes();
  if (existing.some((r) => r.userId === userId)) return;

  const seeded = SEED_RECIPES.map((r) => ({
    ...r,
    id: `${r.id}-${userId.slice(0, 8)}`,
    userId,
  }));
  await writeLocalRecipes([...seeded, ...existing]);
}

export async function listRecipes(
  userId: string,
  accessToken?: string
): Promise<{
  recipes: Recipe[];
  storageMode: 'supabase' | 'local';
}> {
  const supabase = getSupabaseClientForToken(accessToken);
  if (supabase) {
    const { data, error } = await supabase
      .from('recipes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      return {
        recipes: (data as DbRow[]).map(rowToRecipe),
        storageMode: 'supabase',
      };
    }
  }

  const local = await readLocalRecipes();
  const userRecipes = local.filter((r) => r.userId === userId);
  return {
    recipes: userRecipes.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    storageMode: isSupabaseConfigured() ? 'supabase' : 'local',
  };
}

export async function createRecipe(
  recipe: Recipe,
  userId: string,
  accessToken?: string
): Promise<Recipe> {
  const supabase = getSupabaseClientForToken(accessToken);
  if (supabase) {
    const { data, error } = await supabase
      .from('recipes')
      .insert(recipeToRow(recipe, userId))
      .select()
      .single();
    if (!error && data) {
      return rowToRecipe(data as DbRow);
    }
  }

  const recipes = await readLocalRecipes();
  const withUser = { ...recipe, userId };
  await writeLocalRecipes([withUser, ...recipes]);
  return withUser;
}

export async function updateRecipe(
  id: string,
  patch: Partial<Recipe>,
  userId: string,
  accessToken?: string
): Promise<Recipe | null> {
  const supabase = getSupabaseClientForToken(accessToken);
  if (supabase) {
    const updatePayload: Partial<DbRow> = {};
    if (patch.title !== undefined) updatePayload.title = patch.title;
    if (patch.imageUrl !== undefined) updatePayload.image_url = patch.imageUrl;
    if (patch.category !== undefined) updatePayload.category = patch.category;
    if (patch.prepTime !== undefined) updatePayload.prep_time = patch.prepTime;
    if (patch.servings !== undefined) updatePayload.servings = patch.servings;
    if (patch.ingredients !== undefined) updatePayload.ingredients = patch.ingredients;
    if (patch.steps !== undefined) updatePayload.steps = patch.steps;
    if (patch.shoppingList !== undefined) updatePayload.shopping_list = patch.shoppingList;
    if (patch.notes !== undefined) updatePayload.notes = patch.notes;

    const { data, error } = await supabase
      .from('recipes')
      .update(updatePayload)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (!error && data) {
      return rowToRecipe(data as DbRow);
    }
  }

  const recipes = await readLocalRecipes();
  const idx = recipes.findIndex((r) => r.id === id && r.userId === userId);
  if (idx === -1) return null;

  const updatedRecipe = { ...recipes[idx], ...patch };
  recipes[idx] = updatedRecipe;
  await writeLocalRecipes(recipes);
  return updatedRecipe;
}

export async function deleteRecipe(
  id: string,
  userId: string,
  accessToken?: string
): Promise<boolean> {
  const supabase = getSupabaseClientForToken(accessToken);
  if (supabase) {
    const { error } = await supabase
      .from('recipes')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (!error) return true;
  }

  const recipes = await readLocalRecipes();
  const filtered = recipes.filter((r) => !(r.id === id && r.userId === userId));
  if (filtered.length === recipes.length) return false;
  await writeLocalRecipes(filtered);
  return true;
}
