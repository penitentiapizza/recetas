'use client';

import React, { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabase';

export interface ClientUser {
  id: string;
  email: string;
  name: string;
  accessToken?: string;
}

interface AuthGateProps {
  supabaseEnabled: boolean;
  onAuthenticated: (user: ClientUser) => void;
}

export function AuthGate({ supabaseEnabled, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (supabaseEnabled) {
        const supabase = getSupabaseClient();
        if (!supabase) {
          setError('No se pudo inicializar Supabase.');
          return;
        }

        if (mode === 'register') {
          const { data, error: signUpError } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { full_name: name.trim() },
            },
          });

          if (signUpError) {
            setError(signUpError.message);
            return;
          }

          if (data.session && data.user) {
            onAuthenticated({
              id: data.user.id,
              email: data.user.email || email,
              name:
                (data.user.user_metadata?.full_name as string) ||
                name.trim() ||
                email.split('@')[0],
              accessToken: data.session.access_token,
            });
          } else {
            setInfo(
              '¡Cuenta creada! Revisá tu email para confirmar el registro y luego iniciá sesión.'
            );
            setMode('login');
          }
          return;
        } else {
          const { data, error: signInError } =
            await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            });

          if (signInError || !data.session || !data.user) {
            setError(signInError?.message || 'Email o contraseña incorrectos.');
            return;
          }

          onAuthenticated({
            id: data.user.id,
            email: data.user.email || email,
            name:
              (data.user.user_metadata?.full_name as string) ||
              data.user.email?.split('@')[0] ||
              'Chef',
            accessToken: data.session.access_token,
          });
          return;
        }
      }

      // Local auth mode
      const endpoint =
        mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setError(data.error || 'No se pudo continuar.');
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setError('Ocurrió un error de conexión. Intentá nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand">
            <div className="brand-mark">R</div>
            <div>
              <span className="brand-name">Recetas</span>
              <span className="brand-sub">Tu recetario de TikTok e Instagram</span>
            </div>
          </div>
        </div>
      </header>

      <main className="auth-main">
        <div className="auth-showcase">
          <h1>Guardá cada receta que ves en redes, lista para cocinar.</h1>
          <p>
            Registrate en segundos para armar tu recetario personal: pegá un link
            de TikTok o Instagram, guardá ingredientes, pasos, foto y tildá tu
            lista de compras por categoría.
          </p>

          <div className="auth-photo-grid">
            <div className="auth-photo-card">
              <img src="/images/carbonara.jpg" alt="Pasta carbonara" />
            </div>
            <div className="auth-photo-card">
              <img src="/images/tiramisu.jpg" alt="Tiramisú clásico" />
            </div>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
            >
              Crear cuenta
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
            >
              Iniciar sesión
            </button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <div className="auth-field">
                <label htmlFor="auth-name">Tu nombre</label>
                <input
                  id="auth-name"
                  type="text"
                  className="field-input"
                  placeholder="Ej: Sofía"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                className="field-input"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password">Contraseña</label>
              <input
                id="auth-password"
                type="password"
                className="field-input"
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <div className="auth-error">{error}</div>}
            {info && <div className="auth-info">{info}</div>}

            <button
              id="auth-submit-btn"
              type="submit"
              className="btn-primary"
              style={{ width: '100%', marginTop: 4 }}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="spin" /> Procesando...
                </>
              ) : mode === 'register' ? (
                <>
                  Registrarme y entrar <ArrowRight size={17} />
                </>
              ) : (
                <>
                  Entrar a mis recetas <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
