'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

// Minimal magic-link login. Real tenant isolation is enforced by RLS once
// signed in; this just establishes who auth.uid() is.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={signIn} className="panel p-6 w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold">Collectibles Vault</h1>
        <p className="text-sm text-vault-muted">Sign in to access your vault.</p>
        {sent ? (
          <p className="text-sm text-vault-accent">Check your email for a sign-in link.</p>
        ) : (
          <>
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button className="btn btn-accent w-full justify-center" type="submit">
              Send magic link
            </button>
          </>
        )}
        <button
          type="button"
          className="text-xs text-vault-muted underline"
          onClick={() => router.refresh()}
        >
          Already signed in? Continue
        </button>
      </form>
    </main>
  );
}
