import React, { useState } from 'react';
import { Wallet, Lock, Mail } from 'lucide-react';
import { useBudget } from '../context/BudgetContext';

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/user-not-found') || msg.includes('auth/wrong-password')) {
    return "Email ou mot de passe incorrect. Si c'est votre première connexion, cliquez sur « Pas encore de compte ? Créer un accès » ci-dessous.";
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'Un compte existe déjà avec cette adresse email. Cliquez sur « Se connecter ».';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  if (msg.includes('auth/invalid-email')) {
    return 'Adresse email invalide.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Fenêtre de connexion Google fermée avant la fin.';
  }
  if (msg.includes('auth/popup-blocked')) {
    return 'Fenêtre popup bloquée par le navigateur. Redirection automatique en cours...';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return "Ce domaine n'est pas encore autorisé dans Firebase (Authentication → Paramètres → Domaines autorisés).";
  }
  if (msg.includes('auth/operation-not-allowed')) {
    return "Cette méthode de connexion n'est pas encore activée dans votre console Firebase.";
  }
  return msg ? msg.replace('Firebase: ', '') : 'Impossible de vous connecter. Vérifiez vos identifiants.';
}

export function AuthScreen() {
  const { authError, signInWithGoogle, signInWithEmail, signUpWithEmail } = useBudget();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const displayedError = error ?? (authError ? formatAuthError(new Error(authError)) : null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || password.length < 6) {
      setError('Veuillez saisir un email valide et un mot de passe (6 caractères minimum).');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg-page)' }}>
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-stone-900 text-white flex items-center justify-center mx-auto">
            <Wallet size={20} strokeWidth={1.8} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">MON BUDGET</h1>
          <p className="text-xs text-stone-500">
            Connectez-vous pour retrouver vos données en ligne sur tous vos appareils.
          </p>
        </div>

        <div className="surface-card p-5 space-y-4">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="btn-secondary w-full"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.2 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V6.7H1.2C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.3l4-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.7l4 3.1c.9-2.9 3.6-5 6.8-5z"
              />
            </svg>
            Continuer avec Google
          </button>

          <div className="flex items-center gap-3 text-[11px] text-stone-400">
            <div className="h-px flex-1 bg-stone-200" />
            <span>ou par email</span>
            <div className="h-px flex-1 bg-stone-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-stone-700 mb-1">
                Adresse email
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-3 text-stone-400" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="field-input"
                  style={{ paddingLeft: 34 }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-pass" className="block text-xs font-medium text-stone-700 mb-1">
                Mot de passe
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-3 text-stone-400" />
                <input
                  id="auth-pass"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="field-input"
                  style={{ paddingLeft: 34 }}
                />
              </div>
            </div>

            {displayedError && (
              <div
                className="p-2.5 rounded-lg text-xs border"
                style={{
                  background: 'var(--negative-soft)',
                  borderColor: 'var(--negative-border)',
                  color: 'var(--negative)',
                }}
              >
                {displayedError}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading
                ? 'Connexion...'
                : mode === 'login'
                ? 'Se connecter'
                : 'Créer mon accès privé'}
            </button>
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError(null);
              }}
              className="text-xs font-medium text-stone-600 hover:text-stone-900 bg-transparent border-0 cursor-pointer"
            >
              {mode === 'login'
                ? "Pas encore de compte ? Créer un accès"
                : 'Déjà un compte ? Se connecter'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
