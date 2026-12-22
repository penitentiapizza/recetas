'use client';

import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Plus,
  ShoppingBasket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { RECIPE_CATEGORIES, Recipe, RecipeCategory, ShoppingItem } from '@/types/recipe';

interface RecipeDetailModalProps {
  recipe: Recipe;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Recipe>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export function RecipeDetailModal({
  recipe,
  onClose,
  onUpdate,
  onDelete,
  onToast,
}: RecipeDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'recipe' | 'shopping'>('recipe');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('');

  const checkedCount = recipe.shoppingList.filter((i) => i.checked).length;
  const totalCount = recipe.shoppingList.length;

  const handleToggleItem = async (itemId: string) => {
    const updatedList = recipe.shoppingList.map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );
    await onUpdate(recipe.id, { shoppingList: updatedList });
  };

  const handleAddShoppingItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const newItem: ShoppingItem = {
      id: `shop-${Date.now()}`,
      name: newItemName.trim(),
      quantity: newItemQty.trim() || '1 unidad',
      checked: false,
    };
    await onUpdate(recipe.id, {
      shoppingList: [...recipe.shoppingList, newItem],
    });
    setNewItemName('');
    setNewItemQty('');
  };

  const handleRemoveShoppingItem = async (itemId: string) => {
    await onUpdate(recipe.id, {
      shoppingList: recipe.shoppingList.filter((i) => i.id !== itemId),
    });
  };

  const handleUncheckAll = async () => {
    await onUpdate(recipe.id, {
      shoppingList: recipe.shoppingList.map((i) => ({ ...i, checked: false })),
    });
  };

  const handleCopyShoppingList = async () => {
    const pending = recipe.shoppingList.filter((i) => !i.checked);
    const items = pending.length > 0 ? pending : recipe.shoppingList;
    const text = `🛒 Lista de compras — ${recipe.title}\n${items
      .map((i) => `• ${i.quantity ? `${i.quantity} ` : ''}${i.name}`)
      .join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      onToast('Lista de compras copiada al portapapeles');
    } catch {
      onToast('No se pudo copiar automáticamente');
    }
  };

  const handleCategoryChange = async (cat: RecipeCategory) => {
    await onUpdate(recipe.id, { category: cat });
    onToast(`Movida a ${cat}`);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="tag-pill" style={{ background: 'var(--accent-terracotta-soft)', color: 'var(--accent-terracotta)' }}>
              {recipe.platform === 'tiktok'
                ? 'TikTok'
                : recipe.platform === 'instagram'
                  ? 'Instagram'
                  : 'Receta'}
            </span>
            {recipe.author && (
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                {recipe.author}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {recipe.sourceUrl && (
              <a
                href={recipe.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.8rem', textDecoration: 'none' }}
              >
                Ver video original <ExternalLink size={13} />
              </a>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={() => onDelete(recipe.id)}
              title="Eliminar receta"
              aria-label="Eliminar receta"
            >
              <Trash2 size={17} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Cerrar"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="detail-hero">
            <div className="detail-photo">
              <img
                src={recipe.imageUrl || '/images/carbonara.jpg'}
                alt={recipe.title}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/images/carbonara.jpg';
                }}
              />
            </div>

            <div className="detail-info">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <select
                  className="field-select"
                  value={recipe.category}
                  onChange={(e) =>
                    handleCategoryChange(e.target.value as RecipeCategory)
                  }
                  aria-label="Categoría de la receta"
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: 'var(--accent-terracotta)',
                    padding: '5px 10px',
                  }}
                >
                  {RECIPE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <h2>{recipe.title}</h2>

              <div className="detail-tags">
                {recipe.prepTime && (
                  <span className="tag-pill">
                    <Clock size={14} /> {recipe.prepTime}
                  </span>
                )}
                {recipe.servings && (
                  <span className="tag-pill">
                    <Users size={14} /> {recipe.servings}
                  </span>
                )}
                <span
                  className="tag-pill"
                  style={{
                    background: 'var(--accent-olive-soft)',
                    color: 'var(--accent-olive)',
                  }}
                >
                  <ShoppingBasket size={14} /> {checkedCount}/{totalCount} comprados
                </span>
              </div>
            </div>
          </div>

          <div className="detail-tabs">
            <button
              type="button"
              className={`detail-tab ${activeTab === 'recipe' ? 'active' : ''}`}
              onClick={() => setActiveTab('recipe')}
            >
              Ingredientes y Pasos
            </button>
            <button
              type="button"
              className={`detail-tab ${activeTab === 'shopping' ? 'active' : ''}`}
              onClick={() => setActiveTab('shopping')}
            >
              Lista de Compras ({checkedCount}/{totalCount})
            </button>
          </div>

          {activeTab === 'recipe' ? (
            <div className="recipe-columns">
              <div>
                <h3 className="section-heading">Ingredientes</h3>
                <ul className="ingredient-list">
                  {recipe.ingredients.map((ing) => (
                    <li key={ing.id} className="ingredient-row">
                      <span>{ing.name}</span>
                      <span className="ingredient-qty">{ing.quantity}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="section-heading">Paso a paso</h3>
                <ol className="step-list">
                  {recipe.steps.map((step, idx) => (
                    <li key={idx} className="step-item">
                      <span className="step-num">{idx + 1}</span>
                      <p style={{ fontSize: '0.94rem' }}>{step}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <div className="shopping-panel">
              <div className="shopping-header">
                <div>
                  <h3 className="serif" style={{ fontSize: '1.2rem' }}>
                    Lista para el súper
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                    Tildá lo que ya tenés en casa o vas metiendo al carrito.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleCopyShoppingList}
                  >
                    <Copy size={14} /> Copiar faltantes
                  </button>
                  {checkedCount > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={handleUncheckAll}
                    >
                      Desmarcar todo
                    </button>
                  )}
                </div>
              </div>

              <ul className="shopping-list">
                {recipe.shoppingList.map((item) => (
                  <li
                    key={item.id}
                    className={`shopping-row ${item.checked ? 'checked' : ''}`}
                  >
                    <button
                      type="button"
                      className="shopping-check-btn"
                      onClick={() => handleToggleItem(item.id)}
                    >
                      <span className="checkbox-box">
                        {item.checked && <Check size={13} strokeWidth={3} />}
                      </span>
                      <span className="shopping-name" style={{ flex: 1 }}>
                        {item.name}
                      </span>
                      <span className="ingredient-qty" style={{ fontSize: '0.84rem' }}>
                        {item.quantity}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleRemoveShoppingItem(item.id)}
                      aria-label="Eliminar de la lista"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleAddShoppingItem} className="add-shopping-form">
                <input
                  type="text"
                  className="field-input"
                  style={{ width: '130px' }}
                  placeholder="Cant. (ej: 200 g)"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(e.target.value)}
                />
                <input
                  type="text"
                  className="field-input"
                  style={{ flex: 1 }}
                  placeholder="Agregar otro producto a la lista..."
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                />
                <button type="submit" className="btn-primary" style={{ padding: '9px 16px' }}>
                  <Plus size={16} /> Sumar
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
