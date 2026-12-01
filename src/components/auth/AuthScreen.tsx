import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  User,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DemoBadge } from '../common/DemoBadge';

interface AuthScreenProps {
  onBackToWelcome: () => void;
}

export function AuthScreen({ onBackToWelcome }: AuthScreenProps) {
  const { authMode, signIn, signUp, sessionMessage, clearSessionMessage } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    clearSessionMessage();

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && !displayName.trim()) {
      setError('Please enter your name for your WattWise profile.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
      } else {
        const notice = await signUp(email.trim(), password, displayName.trim());
        if (notice) {
          setInfoMessage(notice);
          setMode('login');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1C1F1D] flex flex-col justify-between px-4 py-6 sm:px-8">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <button
          type="button"
          onClick={onBackToWelcome}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E2DFD7] bg-white px-3.5 py-2 text-xs font-semibold text-[#4D534E] shadow-2xs transition hover:bg-[#FAF9F6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Welcome
        </button>

        <DemoBadge
          label={authMode === 'supabase' ? 'Supabase Auth Active' : 'Local Dev Auth'}
        />
      </header>

      <main className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-3xl border border-[#E6E3DC] bg-white p-6 shadow-[0_12px_36px_rgba(28,31,29,0.06)] sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4A7C59] text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#1C1F1D]">
                {mode === 'login' ? 'Sign in to WattWise' : 'Create your WattWise account'}
              </h1>
              <p className="text-xs text-[#646A65]">
                Your rooms, appliances, readings, and bills stay private to your account.
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="mt-6 grid grid-cols-2 rounded-2xl bg-[#F3F1EB] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-[#1C1F1D] shadow-xs'
                  : 'text-[#626863] hover:text-[#1C1F1D]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-[#1C1F1D] shadow-xs'
                  : 'text-[#626863] hover:text-[#1C1F1D]'
              }`}
            >
              Create Account
            </button>
          </div>

          {sessionMessage && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#EED8C5] bg-[#FAF0E6] p-3 text-xs text-[#9A5B25]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{sessionMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#CFE0D4] bg-[#EBF2ED] p-3 text-xs text-[#2B5237]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E7C2B9] bg-[#FDF2F0] p-3 text-xs text-[#A33D26]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-[#3C413D]"
                >
                  Display Name
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A807B]" />
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] py-2.5 pl-10 pr-3.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#3C413D]"
              >
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A807B]" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] py-2.5 pl-10 pr-3.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[#3C413D]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A807B]" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                  className="w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] py-2.5 pl-10 pr-3.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4A7C59] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3C6849] disabled:opacity-65"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : mode === 'login' ? (
                'Sign In'
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-[#707671]">
            {authMode === 'supabase'
              ? 'Secured with Supabase Auth & PostgreSQL Row Level Security.'
              : 'Running in local development mode. Connect Supabase in .env for cloud production auth.'}
          </p>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-[#737974]">
        WattWise — Smart Home Electricity Bill Predictor
      </footer>
    </div>
  );
}
