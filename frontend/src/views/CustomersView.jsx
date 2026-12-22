import { useMemo, useState } from 'react';
import { CreditCard, Mail, Phone, UserRound, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/SearchInput';
import { EmptyState } from '@/components/EmptyState';

const AVATAR_TONES = [
  'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300',
  'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
  'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-300',
  'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300',
];

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

export function CustomersView({ customers }) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return customers;
    return customers.filter((c) =>
      `${c.fullname} ${c.email || ''} ${c.phones || ''} ${c.customerid}`.toLowerCase().includes(needle)
    );
  }, [customers, q]);

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search customer, e-mail, phone…" />
        <span className="text-xs text-muted-foreground">{filtered.length} customer(s)</span>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="No customers match" description="Try a different search term." icon={Users} />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c, i) => (
            <Card key={c.customerid} className="transition-shadow hover:shadow-md">
              <CardHeader className="flex-row items-start gap-3 space-y-0 pb-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${AVATAR_TONES[i % AVATAR_TONES.length]}`}
                >
                  {initials(c.fullname)}
                </div>
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate">{c.fullname}</CardTitle>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    Customer #{c.customerid} · Person #{c.personid}
                  </p>
                </div>
                {Number(c.isemployee) === 1 ? <Badge variant="warning">Also Employee</Badge> : null}
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{c.email || 'No e-mail on file'}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate" title={c.phones}>
                    {c.phones || 'No phone on file'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t pt-2">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <CreditCard className="h-3.5 w-3.5" />
                    Accounts owned
                  </span>
                  <span className="num font-semibold">{c.accountcount}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
