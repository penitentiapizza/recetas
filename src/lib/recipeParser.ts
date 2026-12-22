import {
  ExtractedRecipeDraft,
  Ingredient,
  RecipeCategory,
  RecipePlatform,
  ShoppingItem,
} from '@/types/recipe';

export function detectPlatform(url: string): RecipePlatform {
  const lower = url.toLowerCase();
  if (lower.includes('tiktok.com') || lower.includes('vm.tiktok')) {
    return 'tiktok';
  }
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) {
    return 'instagram';
  }
  return 'manual';
}

export function inferCategory(text: string): RecipeCategory {
  const lower = text.toLowerCase();

  if (
    /(tiramis[uú]|torta|pastel|cake|brownie|bud[ií]n|flan|helado|galleta|cookie|postre|dulce|mousse|cheesecake|alfajor|chocolate|nutella|chocotorta)/.test(
      lower
    )
  ) {
    return 'Postres y Dulces';
  }
  if (
    /(pasta|fideos|spaghetti|tallarines|ravioles|[ñn]oquis|lasagna|lasa[ñn]a|carbonara|bolognesa|pizza|focaccia|pan\b|masa|empanada|tarta salada)/.test(
      lower
    )
  ) {
    return 'Pastas y Panificados';
  }
  if (
    /(desayuno|merienda|tostada|avocado toast|panqueque|pancake|waffle|avena|granola|yogur|medialuna|croissant|caf[eé]|huevos revueltos)/.test(
      lower
    )
  ) {
    return 'Desayuno y Merienda';
  }
  if (
    /(ensalada|salad|bowl|quinoa|poke|saludable|fit\b|verduras|vegetales|palta|aguacate)/.test(
      lower
    )
  ) {
    return 'Ensaladas y Saludable';
  }
  if (
    /(bebida|jugo|licuado|smoothie|batido|limonada|c[oó]ctel|cocktail|trago|mocktail|matcha|iced)/.test(
      lower
    )
  ) {
    return 'Bebidas';
  }
  if (
    /(snack|entrada|picada|dip|hummus|guacamole|bruschetta|nachos|croqueta|bastones|chip)/.test(
      lower
    )
  ) {
    return 'Snacks y Entradas';
  }

  return 'Almuerzo y Cena';
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
}

const QUANTITY_REGEX =
  /^((?:\d+(?:[.,/]\d+)?|\d+\s*[-–a]\s*\d+|½|¼|¾|⅓|⅔)\s*(?:kg|g|gr|grs|mg|ml|l|lt|lts|cc|taza|tazas|cdita|cditas|cda|cdas|cucharada|cucharadas|cucharadita|cucharaditas|unidad|unidades|u\.?|diente|dientes|hoja|hojas|rama|ramas|pizca|pizcas|chorrito|chorritos|paquete|paquetes|lata|latas|rodaja|rodajas|feta|fetas|rebanada|rebanadas|puñado|puñados|vaso|vasos|copa|copas|cup|cups|tbsp|tsp|oz|lb)?\b(?:\s+de)?)\s+(.+)$/i;

const TRAILING_QUANTITY_REGEX =
  /^(.+?)\s*[-–:]\s*((?:\d+(?:[.,/]\d+)?|½|¼|¾|c\/n|a gusto|cantidad necesaria).*)$/i;

export function parseIngredientLine(rawLine: string, idx: number): Ingredient {
  const cleaned = rawLine
    .replace(/^[-•*▪▫◦✅☑️✔️🔸🔹🥄🥣🧄🧅🍅🥑🍋🧀🥚🥩🍗🍝🥖]+\s*/u, '')
    .replace(/^\d+[.)]\s*/, '')
    .trim();

  if (!cleaned) {
    return { id: makeId('ing', idx), name: rawLine.trim(), quantity: 'a gusto' };
  }

  const leadingMatch = cleaned.match(QUANTITY_REGEX);
  if (leadingMatch) {
    const qty = leadingMatch[1].replace(/\s+de$/i, '').trim();
    const name = leadingMatch[2].trim();
    return {
      id: makeId('ing', idx),
      name: capitalizeFirst(name),
      quantity: qty,
    };
  }

  const trailingMatch = cleaned.match(TRAILING_QUANTITY_REGEX);
  if (trailingMatch) {
    return {
      id: makeId('ing', idx),
      name: capitalizeFirst(trailingMatch[1].trim()),
      quantity: trailingMatch[2].trim(),
    };
  }

  if (/\b(c\/n|a gusto|cantidad necesaria|al gusto)\b/i.test(cleaned)) {
    const name = cleaned.replace(/\b(c\/n|a gusto|cantidad necesaria|al gusto)\b/gi, '').trim();
    return {
      id: makeId('ing', idx),
      name: capitalizeFirst(name || cleaned),
      quantity: 'a gusto',
    };
  }

  return {
    id: makeId('ing', idx),
    name: capitalizeFirst(cleaned),
    quantity: '1 unidad',
  };
}

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function buildShoppingList(ingredients: Ingredient[]): ShoppingItem[] {
  return ingredients
    .filter((ing) => ing.name.trim().length > 0)
    .map((ing, idx) => ({
      id: makeId('shop', idx),
      name: ing.name,
      quantity: ing.quantity,
      checked: false,
    }));
}

function cleanHashtagsAndMentions(text: string): string {
  return text
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function parseCaptionToRecipe(params: {
  caption: string;
  title?: string;
  imageUrl?: string;
  sourceUrl: string;
  author?: string;
  platform?: RecipePlatform;
}): ExtractedRecipeDraft {
  const platform = params.platform ?? detectPlatform(params.sourceUrl);
  const rawCaption = params.caption || '';

  const lines = rawCaption
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^#[a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ\s#]+$/.test(l));

  let title = params.title ? cleanHashtagsAndMentions(params.title) : '';
  if (!title && lines.length > 0) {
    const firstNonHeader = lines.find(
      (l) => !/^(ingredientes|ingredients|pasos|preparaci[oó]n|instrucciones|steps)/i.test(l)
    );
    title = cleanHashtagsAndMentions(firstNonHeader || 'Receta guardada').slice(0, 90);
  }
  if (!title) {
    title = 'Receta sin título';
  }

  // Extract prep time or servings if mentioned
  const timeMatch = rawCaption.match(/(\d+\s*(?:min(?:utos)?|hs|horas|h)\b)/i);
  const servingsMatch = rawCaption.match(/(\d+\s*(?:porciones|personas|raciones|servings)\b)/i);

  const ingredientsRaw: string[] = [];
  const stepsRaw: string[] = [];

  let mode: 'unknown' | 'ingredients' | 'steps' = 'unknown';

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (
      /^(?:📝|🛒|🥗|🧀|📌|✨)?\s*(ingredientes|ingredients|vas a necesitar|necesit[aá]s)\s*:?$/i.test(
        lower
      ) ||
      /^(ingredientes|ingredients)\s*:/i.test(lower)
    ) {
      mode = 'ingredients';
      const afterColon = line.split(':').slice(1).join(':').trim();
      if (afterColon) {
        afterColon.split(',').forEach((item) => {
          if (item.trim()) ingredientsRaw.push(item.trim());
        });
      }
      continue;
    }

    if (
      /^(?:👩‍🍳|👨‍🍳|🔥|🍳|🥣|📖|➡️)?\s*(preparaci[oó]n|pasos|instrucciones|procedimiento|steps|method|directions|c[oó]mo hacerlo)\s*:?$/i.test(
        lower
      ) ||
      /^(preparaci[oó]n|pasos|instrucciones|steps)\s*:/i.test(lower)
    ) {
      mode = 'steps';
      const afterColon = line.split(':').slice(1).join(':').trim();
      if (afterColon) stepsRaw.push(afterColon);
      continue;
    }

    // Skip the title line if it's identical to title
    if (cleanHashtagsAndMentions(line) === title && mode === 'unknown') {
      continue;
    }

    if (mode === 'ingredients') {
      ingredientsRaw.push(line);
    } else if (mode === 'steps') {
      stepsRaw.push(line.replace(/^\d+[.)]\s*/, '').replace(/^[-•*]\s*/, '').trim());
    } else {
      // Heuristic when no explicit headers are present
      if (/^\d+[.)]\s+/.test(line) || line.length > 75) {
        stepsRaw.push(line.replace(/^\d+[.)]\s*/, '').trim());
      } else if (
        /^[-•*✅🔸🔹]/.test(line) ||
        QUANTITY_REGEX.test(line) ||
        /\b(g|gr|ml|taza|cda|cdita|huevo|harina|az[uú]car|sal|aceite|queso|leche|manteca)\b/i.test(
          line
        )
      ) {
        ingredientsRaw.push(line);
      }
    }
  }

  const ingredients: Ingredient[] =
    ingredientsRaw.length > 0
      ? ingredientsRaw.map((line, i) => parseIngredientLine(line, i))
      : [
          { id: makeId('ing', 0), name: 'Ingrediente principal (editar)', quantity: 'a gusto' },
        ];

  const steps: string[] =
    stepsRaw.length > 0
      ? stepsRaw.filter((s) => s.length > 0)
      : ['Seguí las indicaciones del video original o agregá los pasos acá.'];

  const category = inferCategory(`${title} ${rawCaption}`);
  const shoppingList = buildShoppingList(ingredients);

  return {
    title,
    imageUrl: params.imageUrl || '/images/carbonara.jpg',
    sourceUrl: params.sourceUrl,
    platform,
    author: params.author,
    category,
    prepTime: timeMatch ? timeMatch[1] : undefined,
    servings: servingsMatch ? servingsMatch[1] : undefined,
    ingredients,
    steps,
    shoppingList,
    rawCaption,
  };
}
