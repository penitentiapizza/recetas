import { NextRequest, NextResponse } from 'next/server';
import { detectPlatform, parseCaptionToRecipe } from '@/lib/recipeParser';
import { ExtractedRecipeDraft } from '@/types/recipe';

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/\\n/g, '\n');
}

function extractMetaTag(html: string, property: string): string | undefined {
  const regex1 = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const regex2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`,
    'i'
  );
  const match = html.match(regex1) || html.match(regex2);
  return match ? decodeHtmlEntities(match[1]) : undefined;
}

async function fetchTikTokMetadata(url: string) {
  let title = '';
  let caption = '';
  let imageUrl = '';
  let author = '';

  try {
    const oembedRes = await fetch(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
      {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (oembedRes.ok) {
      const data = await oembedRes.json();
      caption = data.title || '';
      imageUrl = data.thumbnail_url || '';
      author = data.author_name ? `@${data.author_unique_id || data.author_name}` : '';
      const firstLine = caption.split('\n')[0]?.trim();
      if (firstLine && firstLine.length <= 80) {
        title = firstLine;
      }
    }
  } catch {
    // Fallback to HTML scraping below
  }

  if (!caption || !imageUrl) {
    try {
      const pageRes = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
          'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (pageRes.ok) {
        const html = await pageRes.text();
        if (!imageUrl) {
          imageUrl = extractMetaTag(html, 'og:image') || '';
        }
        if (!caption) {
          caption =
            extractMetaTag(html, 'og:description') ||
            extractMetaTag(html, 'description') ||
            '';
        }
        if (!title) {
          title = extractMetaTag(html, 'og:title') || '';
        }
      }
    } catch {
      // Ignore network errors
    }
  }

  return { title, caption, imageUrl, author };
}

async function fetchInstagramMetadata(url: string) {
  let title = '';
  let caption = '';
  let imageUrl = '';
  let author = '';

  try {
    const cleanUrl = url.split('?')[0];
    const pageRes = await fetch(cleanUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (pageRes.ok) {
      const html = await pageRes.text();
      imageUrl =
        extractMetaTag(html, 'og:image') || extractMetaTag(html, 'twitter:image') || '';
      const ogDesc =
        extractMetaTag(html, 'og:description') || extractMetaTag(html, 'description') || '';
      const ogTitle = extractMetaTag(html, 'og:title') || '';

      // Instagram og:description format: `123 likes, 4 comments - username on Date: "caption..."`
      const igMatch = ogDesc.match(/^.*?-\s*([^\s]+)\s+on\s+[^:]+:\s*"([\s\S]*)"\.?$/i);
      if (igMatch) {
        author = `@${igMatch[1]}`;
        caption = igMatch[2];
      } else {
        caption = ogDesc;
      }

      if (ogTitle && !ogTitle.toLowerCase().includes('instagram')) {
        title = ogTitle;
      }
    }
  } catch {
    // Instagram often blocks automated requests
  }

  return { title, caption, imageUrl, author };
}

async function refineWithOpenAI(
  draft: ExtractedRecipeDraft,
  caption: string
): Promise<ExtractedRecipeDraft> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || !caption || caption.length < 15) return draft;

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Extraé una receta estructurada en español a partir del texto de un video de TikTok o Instagram. Devolvé JSON válido con: title (string), category (una de: "Desayuno y Merienda", "Almuerzo y Cena", "Pastas y Panificados", "Postres y Dulces", "Ensaladas y Saludable", "Snacks y Entradas", "Bebidas"), prepTime (string opcional), servings (string opcional), ingredients (array de {name, quantity}), steps (array de strings).',
          },
          {
            role: 'user',
            content: caption,
          },
        ],
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return draft;
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return draft;

    const parsed = JSON.parse(content);
    const ingredients = Array.isArray(parsed.ingredients)
      ? parsed.ingredients.map(
          (ing: { name?: string; quantity?: string }, idx: number) => ({
            id: `ing-${Date.now()}-${idx}`,
            name: String(ing.name || 'Ingrediente'),
            quantity: String(ing.quantity || 'a gusto'),
          })
        )
      : draft.ingredients;

    return {
      ...draft,
      title: parsed.title || draft.title,
      category: parsed.category || draft.category,
      prepTime: parsed.prepTime || draft.prepTime,
      servings: parsed.servings || draft.servings,
      ingredients,
      steps:
        Array.isArray(parsed.steps) && parsed.steps.length > 0
          ? parsed.steps.map(String)
          : draft.steps,
      shoppingList: ingredients.map(
        (ing: { id: string; name: string; quantity: string }, idx: number) => ({
          id: `shop-${Date.now()}-${idx}`,
          name: ing.name,
          quantity: ing.quantity,
          checked: false,
        })
      ),
    };
  } catch {
    return draft;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = String(body.url || '').trim();
    const manualCaption = String(body.manualCaption || '').trim();

    if (!url && !manualCaption) {
      return NextResponse.json(
        { error: 'Pegá un link de TikTok o Instagram o el texto de la receta.' },
        { status: 400 }
      );
    }

    const platform = detectPlatform(url);
    let meta = { title: '', caption: manualCaption, imageUrl: '', author: '' };
    let extractionWarning: string | undefined;

    if (url && !manualCaption) {
      if (platform === 'tiktok') {
        meta = await fetchTikTokMetadata(url);
      } else if (platform === 'instagram') {
        meta = await fetchInstagramMetadata(url);
      } else {
        // Generic URL OpenGraph attempt
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
          if (res.ok) {
            const html = await res.text();
            meta.imageUrl = extractMetaTag(html, 'og:image') || '';
            meta.title = extractMetaTag(html, 'og:title') || '';
            meta.caption =
              extractMetaTag(html, 'og:description') ||
              extractMetaTag(html, 'description') ||
              '';
          }
        } catch {
          // Ignore
        }
      }

      if (!meta.caption || meta.caption.length < 20) {
        extractionWarning =
          platform === 'instagram'
            ? 'Instagram restringió la lectura automática de este post. Podés pegar la descripción del video abajo o editar los campos manualmente.'
            : 'No pudimos leer toda la descripción del enlace. Podés pegar el texto de la receta abajo o completarla manualmente.';
      }
    }

    let draft = parseCaptionToRecipe({
      caption: meta.caption,
      title: meta.title,
      imageUrl: meta.imageUrl,
      sourceUrl: url,
      author: meta.author,
      platform,
    });

    if (meta.caption) {
      draft = await refineWithOpenAI(draft, meta.caption);
    }

    if (extractionWarning) {
      draft.extractionWarning = extractionWarning;
    }

    return NextResponse.json({ draft });
  } catch {
    return NextResponse.json(
      { error: 'No se pudo procesar el enlace. Intentá nuevamente.' },
      { status: 500 }
    );
  }
}
