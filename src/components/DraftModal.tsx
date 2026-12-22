'use client';

import React, { useState } from 'react';
import { Plus, Trash2, X, Sparkles, Check } from 'lucide-react';
import {
  ExtractedRecipeDraft,
  Ingredient,
  RECIPE_CATEGORIES,
  RecipeCategory,
} from '@/types/recipe';

interface DraftModalProps {
  draft: ExtractedRecipeDraft;
  onClose: () => void;
  onSave: (draft: ExtractedRecipeDraft) => Promise<void>;
}

export function DraftModal({ draft, onClose, onSave }: DraftModalProps) {
  const [title, setTitle] = useState(draft.title);
  const [imageUrl, setImageUrl] = useState(draft.imageUrl);
  const [category, setCategory] = useState<RecipeCategory>(draft.category);
  const [prepTime, setPrepTime] = useState(draft.prepTime || '');
  const [servings, setServings] = useState(draft.servings || '');
  const [ingredients, setIngredients] = useState<Ingredient[]>(draft.ingredients);
  const [steps, setSteps] = useState<string[]>(draft.steps);
  const [saving, setSaving] = useState(false);

  const handleIngredientChange = (
    idx: number,
    field: 'name' | 'quantity',
    value: string
  ) => {
    setIngredients((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const handleAddIngredient = () => {
    setIngredients((prev) => [
      ...prev,
      { id: `ing-${Date.now()}`, name: '', quantity: '' },
    ]);
  };

  const handleRemoveIngredient = (idx: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleStepChange = (idx: number, value: string) => {
    setSteps((prev) => prev.map((s, i) => (i === idx ? value : s)));
  };

  const handleAddStep = () => {
    setSteps((prev) => [...prev, '']);
  };

  const handleRemoveStep = (idx: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const cleanIngredients = ingredients.filter((i) => i.name.trim().length > 0);
    const cleanSteps = steps.filter((s) => s.trim().length > 0);

    await onSave({
      ...draft,
      title: title.trim() || 'Receta sin título',
      imageUrl: imageUrl.trim() || '/images/carbonara.jpg',
      category,
      prepTime: prepTime.trim() || undefined,
      servings: servings.trim() || undefined,
      ingredients: cleanIngredients,
      steps: cleanSteps,
      shoppingList: cleanIngredients.map((ing, idx) => ({
        id: `shop-${Date.now()}-${idx}`,
        name: ing.name,
        quantity: ing.quantity || 'a gusto',
        checked: false,
      })),
    });
    setSaving(false);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={18} color="var(--accent-terracotta)" />
            <strong className="serif" style={{ fontSize: '1.15rem' }}>
              Revisar receta extraída
            </strong>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {draft.extractionWarning && (
            <div className="alert-warning">{draft.extractionWarning}</div>
          )}

          <div className="detail-hero">
            <div>
              <div className="detail-photo" style={{ marginBottom: 10 }}>
                <img
                  src={imageUrl || '/images/carbonara.jpg'}
                  alt={title}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/images/carbonara.jpg';
                  }}
                />
              </div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                URL de la foto
              </label>
              <input
                type="url"
                className="field-input"
                style={{ width: '100%' }}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                  Nombre de la receta
                </label>
                <input
                  type="text"
                  className="field-input"
                  style={{ width: '100%', fontSize: '1.05rem', fontWeight: 600 }}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                  Categoría donde guardarla
                </label>
                <select
                  className="field-select"
                  style={{ width: '100%' }}
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                >
                  {RECIPE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                    Tiempo (opcional)
                  </label>
                  <input
                    type="text"
                    className="field-input"
                    style={{ width: '100%' }}
                    value={prepTime}
                    onChange={(e) => setPrepTime(e.target.value)}
                    placeholder="Ej: 25 min"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                    Porciones (opcional)
                  </label>
                  <input
                    type="text"
                    className="field-input"
                    style={{ width: '100%' }}
                    value={servings}
                    onChange={(e) => setServings(e.target.value)}
                    placeholder="Ej: 4 porciones"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="recipe-columns">
            <div>
              <div className="section-heading">
                <span>Ingredientes y cantidades</span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                  onClick={handleAddIngredient}
                >
                  <Plus size={14} /> Agregar
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ingredients.map((ing, idx) => (
                  <div key={ing.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      type="text"
                      className="field-input"
                      style={{ width: '38%' }}
                      value={ing.quantity}
                      onChange={(e) =>
                        handleIngredientChange(idx, 'quantity', e.target.value)
                      }
                      placeholder="Cant."
                    />
                    <input
                      type="text"
                      className="field-input"
                      style={{ flex: 1 }}
                      value={ing.name}
                      onChange={(e) =>
                        handleIngredientChange(idx, 'name', e.target.value)
                      }
                      placeholder="Ingrediente"
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleRemoveIngredient(idx)}
                      aria-label="Quitar ingrediente"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="section-heading">
                <span>Pasos de preparación</span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                  onClick={handleAddStep}
                >
                  <Plus size={14} /> Agregar paso
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {steps.map((step, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <span className="step-num" style={{ marginTop: 6 }}>
                      {idx + 1}
                    </span>
                    <textarea
                      className="field-input"
                      style={{ flex: 1, minHeight: 58, resize: 'vertical' }}
                      value={step}
                      onChange={(e) => handleStepChange(idx, e.target.value)}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleRemoveStep(idx)}
                      aria-label="Quitar paso"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 26,
              paddingTop: 18,
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
            }}
          >
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Check size={17} />
              {saving ? 'Guardando...' : 'Guardar receta y lista de compras'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
