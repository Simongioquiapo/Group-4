import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PackageSearch, Mail, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';

export default function ForgotPassword() {
  const { success, error } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      error('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const emailLower = email.trim().toLowerCase();

      // 1. Check if the email exists using a safe SECURITY DEFINER RPC.
      //    Works for anon users before login, without exposing profiles.
      const { data: exists, error: rpcErr } = await supabase.rpc('email_exists', {
        user_email: emailLower,
      });
      if (rpcErr) throw rpcErr;

      if (!exists) {
        error('No account found with that email address.');
        return;
      }

      // 2. Email exists — request the password reset link
      const { error: sbError } = await supabase.auth.resetPasswordForEmail(
        emailLower,
        { redirectTo: `${window.location.origin}/reset-password` }
      );
      if (sbError) throw sbError;

      setSent(true);
      success('Password reset link sent.');
    } catch (err) {
      error(err instanceof Error ? err.message : 'Failed to send reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center mb-4">
            <PackageSearch className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold text-text-main">Reset your password</h1>
          <p className="text-text-sub text-sm mt-1">
            We'll email you a secure link to set a new password.
          </p>
        </div>

        {sent ? (
          <div className="bg-card border border-border rounded-2xl p-6 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
            <div>
              <h2 className="text-lg font-semibold text-text-main">Check your inbox</h2>
              <p className="text-text-sub text-sm mt-1">
                We sent a reset link to <span className="text-text-main">{email}</span>.
                Click it to choose a new password.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to sign in
            </Link>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="bg-card border border-border rounded-2xl p-6 space-y-4"
          >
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
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary hover:bg-primary-hover text-bg font-semibold rounded-lg py-2.5 text-sm transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Sending…' : 'Send reset link'}
            </button>

            <p className="text-center text-sm text-text-sub pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}