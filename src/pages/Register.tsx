import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function Register() {
  const { signUp, user, loading } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const validate = (): string | null => {
    if (fullName.trim().length < 2) return 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter a valid email address.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    if (password !== confirm) return 'Passwords do not match.';
    return null;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      error(err);
      return;
    }
    setSubmitting(true);
    try {
      const { needsConfirmation } = await signUp(
        email.trim(),
        password,
        fullName.trim()
      );
      if (needsConfirmation) {
        setAwaitingConfirmation(true);
        info('Check your inbox to confirm your email.');
      } else {
        success('Account created. Welcome!');
        navigate('/dashboard', { replace: true });
      }
    } catch (e2) {
      const msg = e2 instanceof Error ? e2.message : 'Registration failed.';
      error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center mb-4">
            <img
              src="/image/logo.png"
              alt="SariStock"
              className="w-full h-full object-contain p-1.5"
            />
          </div>
          <h1 className="text-2xl font-semibold text-text-main">Create your account</h1>
          <p className="text-text-sub text-sm mt-1">
            New accounts start with the Employee role.
          </p>
        </div>

        {awaitingConfirmation ? (
          <div className="bg-card border border-border rounded-2xl p-6 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
            <div>
              <h2 className="text-lg font-semibold text-text-main">Confirm your email</h2>
              <p className="text-text-sub text-sm mt-1">
                We sent a confirmation link to <span className="text-text-main">{email}</span>.
                Click the link to activate your account, then sign in.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-block w-full bg-primary hover:bg-primary-hover text-bg font-semibold rounded-lg py-2.5 text-sm transition"
            >
              Go to sign in
            </Link>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="bg-card border border-border rounded-2xl p-6 space-y-4"
          >
            <div>
              <label className="block text-sm text-text-sub mb-1.5">Full name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-sub" />
                <input
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Juan Dela Cruz"
                  className="w-full bg-bg border border-border rounded-lg pl-9 pr-3 py-2.5 text-sm text-text-main placeholder:text-text-sub/60 focus:outline-none focus:border-primary transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-text-sub mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-sub" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-bg border border-border rounded-lg pl-9 pr-3 py-2.5 text-sm text-text-main placeholder:text-text-sub/60 focus:outline-none focus:border-primary transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-text-sub mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-sub" />
                <input
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-bg border border-border rounded-lg pl-9 pr-10 py-2.5 text-sm text-text-main placeholder:text-text-sub/60 focus:outline-none focus:border-primary transition"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-sub hover:text-text-main"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm text-text-sub mb-1.5">Confirm password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-sub" />
                <input
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-bg border border-border rounded-lg pl-9 pr-3 py-2.5 text-sm text-text-main placeholder:text-text-sub/60 focus:outline-none focus:border-primary transition"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary hover:bg-primary-hover text-bg font-semibold rounded-lg py-2.5 text-sm transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Creating account…' : 'Create account'}
            </button>

            <p className="text-center text-sm text-text-sub pt-2">
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}