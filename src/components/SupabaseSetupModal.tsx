'use client';

import React from 'react';
import { Database, X } from 'lucide-react';

interface SupabaseSetupModalProps {
  storageMode: 'supabase' | 'local';
  onClose: () => void;
}

export function SupabaseSetupModal({
  storageMode,
  onClose,
}: SupabaseSetupModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Database size={18} color="var(--accent-olive)" />
            <strong className="serif" style={{ fontSize: '1.15rem' }}>
              Conexión con Supabase y Vercel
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

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-sm)',
              background:
                storageMode === 'supabase'
                  ? 'var(--accent-olive-soft)'
                  : 'var(--bg-warm-subtle)',
              fontSize: '0.9rem',
            }}
          >
            Estado actual:{' '}
            <strong>
              {storageMode === 'supabase'
                ? 'Conectado a Supabase'
                : 'Modo local activo (.data/recipes.json)'}
            </strong>
          </div>

          <p style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
            Tu recetario ya está listo para conectarse a <strong>Supabase</strong> (gratis) y desplegarse en <strong>Vercel</strong> desde GitHub:
          </p>

          <ol style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem' }}>
            <li>
              Creá un proyecto gratuito en <strong>supabase.com</strong> y ejecutá el archivo{' '}
              <code>supabase/schema.sql</code> en el <em>SQL Editor</em>.
            </li>
            <li>
              Copiá tu <code>Project URL</code> y <code>anon public key</code> en{' '}
              <code>.env.local</code> (o en las <em>Environment Variables</em> de Vercel):
              <pre
                style={{
                  marginTop: 8,
                  padding: 12,
                  background: 'var(--bg-page)',
                  borderRadius: 8,
                  fontSize: '0.8rem',
                  overflowX: 'auto',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {`NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key`}
              </pre>
            </li>
            <li>
              Importá el repositorio de GitHub en <strong>vercel.com</strong> y hacé clic en{' '}
              <em>Deploy</em>.
            </li>
          </ol>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn-primary" onClick={onClose}>
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
