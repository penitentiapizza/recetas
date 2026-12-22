'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChefHat,
  Clock,
  Link2,
  Loader2,
  LogOut,
  Search,
  ShoppingBasket,
  Sparkles,
} from 'lucide-react';
import {
  ExtractedRecipeDraft,
  RECIPE_CATEGORIES,
  Recipe,
} from '@/types/recipe';
import { DraftModal } from '@/components/DraftModal';
import { RecipeDetailModal } from '@/components/RecipeDetailModal';
import { SupabaseSetupModal } from '@/components/SupabaseSetupModal';
import { AuthGate, ClientUser } from '@/components/AuthGate';
import { getSupabaseClient } from '@/lib/supabase';

const SAMPLE_CAPTION = `Budín Húmedo de Limón y Amapola 🍋
25 min | 8 porciones

Ingredientes:
- 3 huevos
- 180 g de azúcar
- 100 ml de aceite neutro
- 120 g de yogur natural
- 200 g de harina leudante
- Ralladura y jugo de 2 limones
- 2 cdas de semillas de amapola

Preparación:
1. Batí los huevos con el azúcar hasta que quede espumoso.
2. Sumá el aceite, el yogur, la ralladura y el jugo de limón.
3. Incorporá la harina tamizada y las semillas de amapola con movimientos envolventes.
4. Horneá a 175°C durante 35 minutos hasta que al pinchar salga seco.`;

export default function HomePage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [supabaseEnabled, setSupabaseEnabled] = useState(false);
  const [currentUser, setCurrentUser] = useState<ClientUser | null>(null);

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [storageMode, setStorageMode] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState(false);

  const [urlInput, setUrlInput] = useState('');
  const [manualCaption, setManualCaption] = useState('');
  const [showManualCaption, setShowManualCaption] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');

  const [draft, setDraft] = useState<ExtractedRecipeDraft | null>(null);
  const [activeRecipeId, setActiveRecipeId] = useState<string | null>(null);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const authHeaders = useCallback((): HeadersInit => {
    if (currentUser?.accessToken) {
      return {
        Authorization: `Bearer ${currentUser.accessToken}`,
      };
    }
    return {};
  }, [currentUser]);

  // Check authentication on load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        setSupabaseEnabled(Boolean(data.supabaseEnabled));

        if (data.supabaseEnabled) {
          const supabase = getSupabaseClient();
          if (supabase) {
            const { data: sessionData } = await supabase.auth.getSession();
            const session = sessionData.session;
            if (session?.user) {
              setCurrentUser({
                id: session.user.id,
                email: session.user.email || '',
                name:
                  (session.user.user_metadata?.full_name as string) ||
                  session.user.email?.split('@')[0] ||
                  'Chef',
                accessToken: session.access_token,
              });
            }
          }
        } else if (data.user) {
          setCurrentUser(data.user);
        }
      } finally {
        setAuthChecking(false);
      }
    };
    checkAuth();
  }, []);

  // Load recipes when user is authenticated
  useEffect(() => {
    if (!currentUser) {
      setRecipes([]);
      return;
    }

    const fetchRecipes = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/recipes', {
          headers: authHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          setRecipes(data.recipes || []);
          setStorageMode(data.storageMode || 'local');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchRecipes();
  }, [currentUser, authHeaders]);

  const activeRecipe = useMemo(
    () => recipes.find((r) => r.id === activeRecipeId) || null,
    [recipes, activeRecipeId]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Todas: recipes.length };
    for (const cat of RECIPE_CATEGORIES) counts[cat] = 0;
    for (const r of recipes) {
      counts[r.category] = (counts[r.category] || 0) + 1;
    }
    return counts;
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      const matchesCat =
        selectedCategory === 'Todas' || r.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [recipes, selectedCategory, searchQuery]);

  const handleLogout = async () => {
    if (supabaseEnabled) {
      const supabase = getSupabaseClient();
      if (supabase) await supabase.auth.signOut();
    } else {
      await fetch('/api/auth/logout', { method: 'POST' });
    }
    setCurrentUser(null);
    setActiveRecipeId(null);
    setDraft(null);
  };

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setExtractError(null);

    if (!urlInput.trim() && !manualCaption.trim()) {
      setExtractError('Pegá un link de TikTok o Instagram, o el texto de la receta.');
      return;
    }

    setExtracting(true);
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: urlInput.trim(),
          manualCaption: showManualCaption ? manualCaption.trim() : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExtractError(data.error || 'No se pudo extraer la receta.');
      } else {
        setDraft(data.draft);
      }
    } catch {
      setExtractError('Ocurrió un error de conexión al extraer la receta.');
    } finally {
      setExtracting(false);
    }
  };

  const handleTrySample = async () => {
    setUrlInput('https://www.tiktok.com/@pasteleria.facil/video/739000112233');
    setShowManualCaption(true);
    setManualCaption(SAMPLE_CAPTION);
    setExtracting(true);
    setExtractError(null);

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://www.tiktok.com/@pasteleria.facil/video/739000112233',
          manualCaption: SAMPLE_CAPTION,
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft) {
        setDraft({
          ...data.draft,
          imageUrl: '/images/tiramisu.jpg',
          author: '@pasteleria.facil',
        });
      }
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveDraft = async (finalDraft: ExtractedRecipeDraft) => {
    const res = await fetch('/api/recipes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(finalDraft),
    });
    if (res.ok) {
      const data = await res.json();
      setRecipes((prev) => [data.recipe, ...prev]);
      setDraft(null);
      setUrlInput('');
      setManualCaption('');
      setShowManualCaption(false);
      setSelectedCategory(data.recipe.category);
      showToast(`Guardada en "${data.recipe.category}"`);
    }
  };

  const handleUpdateRecipe = async (id: string, patch: Partial<Recipe>) => {
    setRecipes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
    await fetch(`/api/recipes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(patch),
    });
  };

  const handleDeleteRecipe = async (id: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== id));
    setActiveRecipeId(null);
    await fetch(`/api/recipes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    showToast('Receta eliminada');
  };

  if (authChecking) {
    return (
      <div className="auth-shell" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: 'var(--ink-muted)' }}>Cargando Recetas...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthGate
        supabaseEnabled={supabaseEnabled}
        onAuthenticated={(user) => setCurrentUser(user)}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand">
            <div className="brand-mark">R</div>
            <div>
              <span className="brand-name">Recetas</span>
              <span className="brand-sub">Hola, {currentUser.name}</span>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="status-btn"
              onClick={() => setShowSetupModal(true)}
            >
              <span
                className={`status-dot ${
                  storageMode === 'supabase' ? 'connected' : ''
                }`}
              />
              {storageMode === 'supabase'
                ? 'Supabase conectado'
                : 'Modo local · Conectar Supabase'}
            </button>
            <button
              type="button"
              className="status-btn"
              onClick={handleLogout}
              title="Cerrar sesión"
            >
              <LogOut size={14} />
              Salir
            </button>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <h1 className="hero-title">
              De un link de redes a tu cocina, sin perder ninguna receta.
            </h1>
            <p className="hero-subtitle">
              Pegá un enlace de TikTok o Instagram para extraer automáticamente el
              nombre, la foto, los ingredientes con cantidades, los pasos y tu
              lista de compras para tildar.
            </p>

            <form onSubmit={handleExtract}>
              <div className="paste-box">
                <span className="paste-icon">
                  <Link2 size={19} />
                </span>
                <input
                  id="recipe-url-input"
                  type="url"
                  className="paste-input"
                  placeholder="Pegá acá el link de TikTok o Instagram..."
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                />
                <button
                  id="extract-recipe-btn"
                  type="submit"
                  className="btn-primary"
                  disabled={extracting}
                >
                  {extracting ? (
                    <>
                      <Loader2 size={17} className="spin" /> Extrayendo...
                    </>
                  ) : (
                    <>
                      <Sparkles size={17} /> Extraer receta
                    </>
                  )}
                </button>
              </div>

              {showManualCaption && (
                <div className="manual-caption-box">
                  <label
                    htmlFor="manual-caption-textarea"
                    style={{
                      display: 'block',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      marginBottom: 6,
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    Texto o descripción del video (opcional si el post es privado):
                  </label>
                  <textarea
                    id="manual-caption-textarea"
                    className="manual-textarea"
                    placeholder="Pegá acá la descripción del Reel o TikTok..."
                    value={manualCaption}
                    onChange={(e) => setManualCaption(e.target.value)}
                  />
                </div>
              )}
            </form>

            {extractError && (
              <p
                style={{
                  color: 'var(--accent-terracotta)',
                  fontSize: '0.88rem',
                  marginTop: 10,
                  fontWeight: 500,
                }}
              >
                {extractError}
              </p>
            )}

            <div className="hero-helpers">
              <button
                type="button"
                className="link-btn"
                onClick={() => setShowManualCaption((v) => !v)}
              >
                {showManualCaption
                  ? 'Ocultar texto manual'
                  : '¿Querés pegar también la descripción?'}
              </button>
              <span>·</span>
              <button
                type="button"
                className="link-btn"
                onClick={handleTrySample}
              >
                Probar extracción con un ejemplo
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="catalog">
        <div className="container">
          <div className="catalog-toolbar">
            <div>
              <h2 className="serif" style={{ fontSize: '1.55rem' }}>
                {selectedCategory === 'Todas'
                  ? 'Todas tus recetas'
                  : selectedCategory}
              </h2>
            </div>

            <div className="search-wrap">
              <Search size={16} />
              <input
                id="recipe-search-input"
                type="search"
                className="search-input"
                placeholder="Buscar por nombre o ingrediente..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="category-tabs" role="tablist" aria-label="Categorías">
            {(['Todas', ...RECIPE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`cat-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                <span>{cat}</span>
                <span className="cat-count">{categoryCounts[cat] ?? 0}</span>
              </button>
            ))}
          </div>

          {loading ? (
            <div className="empty-state">
              <p style={{ color: 'var(--ink-muted)' }}>Cargando tus recetas...</p>
            </div>
          ) : filteredRecipes.length === 0 ? (
            <div className="empty-state">
              <ChefHat
                size={36}
                color="var(--ink-muted)"
                style={{ margin: '0 auto 10px' }}
              />
              <h3 className="serif" style={{ fontSize: '1.25rem', marginBottom: 6 }}>
                No hay recetas en esta categoría todavía
              </h3>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
                Pegá un link arriba para guardar tu primera receta en{' '}
                <strong>{selectedCategory}</strong>.
              </p>
            </div>
          ) : (
            <div className="recipe-grid">
              {filteredRecipes.map((recipe) => {
                const checked = recipe.shoppingList.filter((i) => i.checked).length;
                const total = recipe.shoppingList.length;
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    className="recipe-card"
                    onClick={() => setActiveRecipeId(recipe.id)}
                  >
                    <div className="card-media">
                      <img
                        src={recipe.imageUrl || '/images/carbonara.jpg'}
                        alt={recipe.title}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            '/images/carbonara.jpg';
                        }}
                      />
                      <span className="platform-tag">
                        {recipe.platform === 'tiktok'
                          ? 'TikTok'
                          : recipe.platform === 'instagram'
                            ? 'Instagram'
                            : 'Receta'}
                      </span>
                    </div>

                    <div className="card-body">
                      <span className="card-cat">{recipe.category}</span>
                      <h3 className="card-title">{recipe.title}</h3>

                      <div className="card-meta">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Clock size={13} />
                          {recipe.prepTime || `${recipe.ingredients.length} ing.`}
                        </span>
                        <span className="shop-progress">
                          <ShoppingBasket size={14} />
                          {checked}/{total} compras
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {draft && (
        <DraftModal
          draft={draft}
          onClose={() => setDraft(null)}
          onSave={handleSaveDraft}
        />
      )}

      {activeRecipe && (
        <RecipeDetailModal
          recipe={activeRecipe}
          onClose={() => setActiveRecipeId(null)}
          onUpdate={handleUpdateRecipe}
          onDelete={handleDeleteRecipe}
          onToast={showToast}
        />
      )}

      {showSetupModal && (
        <SupabaseSetupModal
          storageMode={storageMode}
          onClose={() => setShowSetupModal(false)}
        />
      )}

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}
