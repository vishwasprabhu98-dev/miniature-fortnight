import React, { useState } from 'react';
import { Wallet, Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthScreen: React.FC = () => {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, continueInLocalMode } =
    useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-dvh flex items-center justify-center px-5 py-10"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2.5">
          <div
            className="h-[72px] w-[72px] rounded-[20px] mx-auto flex items-center justify-center text-white"
            style={{
              background: 'linear-gradient(145deg, #8E70FF 0%, #6342F0 100%)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <Wallet size={34} />
          </div>
          <div>
            <h1
              className="text-[28px] font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Ledgerly
            </h1>
            <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              Sign in to sync your monthly ledger & fixed bills
            </p>
          </div>
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {/* iOS InsetGrouped Credentials Box */}
          <div className="ios-card rounded-[16px] overflow-hidden">
            <div className="flex items-center gap-3 px-4 h-12 ios-hairline-b">
              <Mail size={16} style={{ color: 'var(--text-muted)' }} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full bg-transparent text-[15px] outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div className="flex items-center gap-3 px-4 h-12">
              <Lock size={16} style={{ color: 'var(--text-muted)' }} />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-transparent text-[15px] outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          {error && (
            <div
              className="rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger)',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 rounded-[14px] font-semibold text-[15px] text-white cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="w-full h-12 rounded-[14px] font-semibold text-[15px] ios-card flex items-center justify-center gap-2 cursor-pointer transition-opacity active:opacity-70 disabled:opacity-50"
            style={{ color: 'var(--text-primary)' }}
          >
            <span>Continue with Google</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError('');
            }}
            className="w-full text-center text-[14px] font-medium cursor-pointer py-1"
            style={{ color: 'var(--accent)' }}
          >
            {mode === 'signin'
              ? "Don't have an account? Create one"
              : 'Already have an account? Sign in'}
          </button>

          <button
            type="button"
            onClick={continueInLocalMode}
            className="w-full text-center text-[13px] font-medium cursor-pointer py-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Continue offline on this device
          </button>
        </div>
      </div>
    </div>
  );
};
