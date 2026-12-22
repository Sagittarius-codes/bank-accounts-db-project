import { useMemo } from 'react';
import { ArrowLeftRight, Building2, CreditCard, Landmark, Wallet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatCard } from '@/components/StatCard';
import { AccountTypeBadge, TransactionBadge } from '@/components/Badges';
import { EmptyState } from '@/components/EmptyState';
import { fmtDate, fmtPKR } from '@/lib/utils';

const PIE_COLORS = ['#0f766e', '#f59e0b', '#0ea5e9', '#8b5cf6'];

const tooltipStyle = {
  borderRadius: 8,
  border: '1px solid hsl(var(--border))',
  background: 'hsl(var(--card))',
  color: 'hsl(var(--card-foreground))',
  fontSize: 12,
};

function ChartCard({ title, subtitle, children }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>{title}</CardTitle>
        {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
      </CardHeader>
      <CardContent className="pt-2">{children}</CardContent>
    </Card>
  );
}

export function OverviewView({ branches, accounts, transactions, loans, city, onOpenAccount }) {
  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0),
    [accounts]
  );
  const savings = accounts.filter((a) => a.accounttype === 'Savings').length;
  const checking = accounts.filter((a) => a.accounttype === 'Checking').length;
  const loanBook = loans.reduce((sum, l) => sum + Number(l.amount || 0), 0);

  const cityData = useMemo(() => {
    const map = new Map();
    for (const b of branches) {
      const key = b.city || 'Unknown';
      const current = map.get(key) || { city: key, balance: 0, accounts: 0 };
      current.balance += Number(b.totalbalance || 0);
      current.accounts += Number(b.accountcount || 0);
      map.set(key, current);
    }
    return [...map.values()].sort((a, b) => b.balance - a.balance);
  }, [branches]);

  const typeData = useMemo(() => {
    const map = new Map();
    for (const t of transactions) {
      map.set(t.transtype, (map.get(t.transtype) || 0) + Number(t.amount || 0));
    }
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [transactions]);

  const recent = transactions.slice(0, 6);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Balance"
          value={totalBalance.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          prefix="PKR"
          hint={city === 'All' ? 'All branches' : `Branches in ${city}`}
          icon={Wallet}
          tone="teal"
        />
        <StatCard
          title="Total Accounts"
          value={accounts.length}
          hint={`${savings} Savings · ${checking} Checking`}
          icon={CreditCard}
          tone="sky"
        />
        <StatCard
          title="Branches"
          value={branches.length}
          hint={city === 'All' ? 'Islamabad · Lahore · Karachi' : `Filtered to ${city}`}
          icon={Building2}
        />
        <StatCard
          title="Loan Book"
          value={loanBook.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          prefix="PKR"
          hint={`${loans.length} loans outstanding`}
          icon={Landmark}
          tone="amber"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard title="Deposits by city" subtitle="Total account balance held by each branch city">
            {cityData.length === 0 ? (
              <EmptyState title="No branch data" icon={Building2} />
            ) : (
              <ResponsiveContainer width="100%" height={270}>
                <BarChart data={cityData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0f766e" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0.75} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="city" tickLine={false} axisLine={false} fontSize={12} stroke="hsl(var(--muted-foreground))" />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted) / 0.5)' }}
                    contentStyle={tooltipStyle}
                    formatter={(value, name) => [fmtPKR(value), name === 'balance' ? 'Total balance' : name]}
                  />
                  <Bar dataKey="balance" radius={[6, 6, 0, 0]} fill="url(#balanceGradient)" maxBarSize={64} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        <ChartCard title="Transaction mix" subtitle="Value processed by transaction type">
          {typeData.length === 0 ? (
            <EmptyState title="No transactions" icon={ArrowLeftRight} />
          ) : (
            <ResponsiveContainer width="100%" height={270}>
              <PieChart>
                <Pie
                  data={typeData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {typeData.map((entry, i) => (
                    <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => fmtPKR(value)} />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">
            {typeData.map((t, i) => (
              <span key={t.name} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                {t.name}
              </span>
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle>Recent transactions</CardTitle>
            <span className="text-xs text-muted-foreground">{transactions.length} loaded</span>
          </CardHeader>
          <CardContent className="p-0">
            {recent.length === 0 ? (
              <EmptyState title="No transactions" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Initiator</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((t) => (
                    <TableRow key={t.transid}>
                      <TableCell className="font-medium">#{t.accountno}</TableCell>
                      <TableCell>
                        <TransactionBadge type={t.transtype} />
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate">{t.initiatorname}</TableCell>
                      <TableCell className="text-muted-foreground">{fmtDate(t.transdate)}</TableCell>
                      <TableCell className="num text-right font-semibold">{fmtPKR(t.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Branch snapshot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {branches.map((b) => (
              <div key={b.branchid} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{b.branchname}</p>
                  <p className="text-xs text-muted-foreground">
                    {b.city} · {b.accountcount} accounts
                  </p>
                </div>
                <span className="num shrink-0 text-sm font-semibold">{fmtPKR(b.totalbalance)}</span>
              </div>
            ))}
            {branches.length === 0 ? <EmptyState title="No branches" icon={Building2} /> : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
