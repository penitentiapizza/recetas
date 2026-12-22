export type RecipePlatform = 'tiktok' | 'instagram' | 'manual';

export const RECIPE_CATEGORIES = [
  'Desayuno y Merienda',
  'Almuerzo y Cena',
  'Pastas y Panificados',
  'Postres y Dulces',
  'Ensaladas y Saludable',
  'Snacks y Entradas',
  'Bebidas',
] as const;

export type RecipeCategory = (typeof RECIPE_CATEGORIES)[number];

export interface Ingredient {
  id: string;
  name: string;
  quantity: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  checked: boolean;
}

export interface Recipe {
  id: string;
  userId?: string;
  title: string;
  imageUrl: string;
  sourceUrl: string;
  platform: RecipePlatform;
  author?: string;
  category: RecipeCategory;
  prepTime?: string;
  servings?: string;
  ingredients: Ingredient[];
  steps: string[];
  shoppingList: ShoppingItem[];
  notes?: string;
  createdAt: string;
}

export interface ExtractedRecipeDraft {
  title: string;
  imageUrl: string;
  sourceUrl: string;
  platform: RecipePlatform;
  author?: string;
  category: RecipeCategory;
  prepTime?: string;
  servings?: string;
  ingredients: Ingredient[];
  steps: string[];
  shoppingList: ShoppingItem[];
  rawCaption?: string;
  extractionWarning?: string;
}
