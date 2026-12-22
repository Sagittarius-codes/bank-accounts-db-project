import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Landmark, LockKeyhole, Mail, ShieldCheck, UserCog, Users, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { SourceSwitch } from '@/components/SourceSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { apiErrorMessage } from '../api';
import { homeForRole, useAuth } from '../AuthContext';

const DEMO_ACCOUNTS = [
  { role: 'Administrator', email: 'admin@pakbank.local', password: 'Admin@2026', icon: ShieldCheck, hint: 'All branches, users, audit logs' },
  { role: 'Branch Manager', email: 'manager.isb@pakbank.local', password: 'Manager@2026', icon: UserCog, hint: 'Islamabad branch only' },
  { role: 'Teller', email: 'teller.isb@pakbank.local', password: 'Teller@2026', icon: Wallet, hint: 'Deposits, withdrawals, transfers' },
  { role: 'Customer', email: 'fatima.zahra@pakbankmail.pk', password: 'Customer@2026', icon: Users, hint: 'Own accounts, loans, profile' },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState(null);

  useEffect(() => {
    if (selectedDemo) {
      setEmail(selectedDemo.email);
      setPassword(selectedDemo.password);
    }
  }, [selectedDemo]);

  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const logged = await login(email, password);
      navigate(homeForRole(logged.role));
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Landmark className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold">PakBank</span>
          </div>
          <div className="flex items-center gap-2">
            <SourceSwitch current="mongo" />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-5 lg:py-14">
        <section className="lg:col-span-2">
          <div className="rounded-2xl bg-gradient-to-br from-primary via-[#123a5e] to-[#0f766e] p-7 text-primary-foreground shadow-lg">
            <Badge className="bg-white/15 text-white hover:bg-white/20">MongoDB edition</Badge>
            <h1 className="mt-4 text-3xl font-bold leading-tight">Banking workspace for every role.</h1>
            <p className="mt-3 text-sm leading-relaxed text-primary-foreground/80">
              One application, four experiences: administrators run the bank, managers run their
              branch, tellers serve the counter, and customers manage their own money.
            </p>
            <ul className="mt-6 space-y-2 text-sm text-primary-foreground/85">
              <li>• Role-scoped data access enforced by the API</li>
              <li>• Live balances, transfers, loans and statements</li>
              <li>• Audit trail for every sensitive action</li>
            </ul>
          </div>

          <div className="mt-5 rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Quick demo logins</p>
            <div className="mt-3 grid gap-2">
              {DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => setSelectedDemo(d)}
                  className="flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors hover:bg-muted/60"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                    <d.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{d.role}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{d.email}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">{d.hint}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              Full list of all 23 logins in <code className="rounded bg-muted px-1">CREDENTIALS.md</code>.
            </p>
          </div>
        </section>

        <section className="lg:col-span-3">
          <div className="mx-auto max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold">Sign in</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Use a demo login from the left or your own credentials.
            </p>

            {error ? (
              <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            ) : null}

            <form className="mt-5 space-y-4" onSubmit={submit}>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="login-email">E-mail</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    className="pl-9"
                    placeholder="you@pakbank.local"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="login-password">Password</label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    className="pl-9"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
              Demo passwords are shared per role. Passwords are stored as bcrypt hashes in MongoDB.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
