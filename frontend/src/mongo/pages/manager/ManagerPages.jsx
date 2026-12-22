import { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CreditCard,
  Landmark,
  Search,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TransactionBadge } from '@/components/Badges';
import { fmtDate, fmtPKR } from '@/lib/utils';
import mongoApi from '../../api';
import { useApi } from '@/hooks/useApi';
import {
  EmptyRow,
  ErrorNote,
  Kpi,
  Loading,
  Pager,
  PageHeader,
  StatusBadge,
} from '../../components/common';

export function ManagerDashboard() {
  const { data, loading, error } = useApi(() => mongoApi.get('/manager/overview').then((r) => r.data));
  if (loading) return <Loading label="Loading branch overview…" />;
  if (error) return <ErrorNote error={error} />;

  const s = data.stats;
  return (
    <div className="animate-fade-in">
      <PageHeader title={data.branch.name} subtitle={`${data.branch.address.street}, ${data.branch.address.city} · Manager workspace`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Branch Balance" value={fmtPKR(s.totalBalance)} hint={`${s.accounts} accounts · ${s.activeAccounts} active`} icon={Wallet} tone="teal" />
        <Kpi label="Customers" value={s.customers} hint="Customers holding branch accounts" icon={Users} tone="sky" />
        <Kpi label="Pending Loans" value={s.pendingLoans} hint={fmtPKR(s.pendingLoanAmount)} icon={Landmark} tone="amber" />
        <Kpi label="Staff" value={s.staff} hint={`${s.frozenAccounts} frozen account(s)`} icon={UserCog} tone="violet" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle>Transaction value by type</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.transactionMix} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="type" tickLine={false} axisLine={false} fontSize={12} stroke="hsl(var(--muted-foreground))" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `${Math.round(v / 1000)}K`} />
                <Tooltip
                  cursor={{ fill: 'hsl(var(--muted) / 0.5)' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))', fontSize: 12 }}
                  formatter={(v) => fmtPKR(v)}
                />
                <Bar dataKey="total" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={70} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle>Loan exposure</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg bg-muted/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Outstanding</p>
              <p className="num mt-1 text-2xl font-bold">{fmtPKR(s.loanOutstanding)}</p>
            </div>
            {data.pendingLoans.slice(0, 4).map((l) => (
              <div key={l.loanNo} className="flex items-center justify-between gap-2 rounded-md border p-3 text-sm">
                <span>
                  <span className="block font-semibold">#{l.loanNo} · {l.borrowerName}</span>
                  <span className="text-xs text-muted-foreground">{l.purpose}</span>
                </span>
                <span className="num text-sm font-semibold">{fmtPKR(l.principal)}</span>
              </div>
            ))}
            {data.pendingLoans.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No pending loans.</p> : null}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="pb-3"><CardTitle>Recent branch transactions</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Initiator</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.recentTransactions.map((t) => (
                <TableRow key={t.transactionNo}>
                  <TableCell className="font-medium">#{t.transactionNo}</TableCell>
                  <TableCell>#{t.accountNo}</TableCell>
                  <TableCell><TransactionBadge type={t.type} /></TableCell>
                  <TableCell>{t.initiator?.name}</TableCell>
                  <TableCell className="text-muted-foreground">{fmtDate(t.date)}</TableCell>
                  <TableCell className="num text-right font-semibold">{fmtPKR(t.amount)}</TableCell>
                </TableRow>
              ))}
              {data.recentTransactions.length === 0 ? <EmptyRow colSpan={6} /> : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export function ManagerAccounts() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState(null);
  const { data, loading, error, run } = useApi(
    () => mongoApi.get('/manager/accounts', { params: { q, type, status, page } }).then((r) => r.data),
    [q, type, status, page]
  );

  const toggleFreeze = async (account) => {
    const next = account.status === 'frozen' ? 'active' : 'frozen';
    await mongoApi.post(`/manager/accounts/${account.accountNo}/freeze`, { status: next });
    setMessage(`Account ${account.accountNo} is now ${next}.`);
    await run();
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Branch Accounts" subtitle="Search, inspect and freeze accounts held at your branch." />
      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input className="h-9 w-60 rounded-md border bg-background pl-9 pr-2 text-sm" placeholder="Account no or owner name…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <select className="h-9 rounded-md border bg-background px-2 text-sm" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="All">All types</option><option value="savings">Savings</option><option value="checking">Checking</option>
            </select>
            <select className="h-9 rounded-md border bg-background px-2 text-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="All">All statuses</option><option value="active">Active</option><option value="frozen">Frozen</option><option value="closed">Closed</option>
            </select>
          </div>
          <span className="text-xs text-muted-foreground">{data?.total ?? 0} account(s)</span>
        </CardHeader>
        <CardContent className="p-0">
          {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorNote error={error} /></div> : (
            <>
              {message ? <p className="px-4 pt-3 text-sm text-emerald-600">{message}</p> : null}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Owners</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((a) => (
                    <TableRow key={a.accountNo}>
                      <TableCell className="font-semibold">#{a.accountNo}</TableCell>
                      <TableCell><span className="capitalize">{a.typeLabel}</span></TableCell>
                      <TableCell className="max-w-[240px] truncate text-muted-foreground">{a.owners.map((o) => `${o.name} (${o.ownershipType})`).join(', ')}</TableCell>
                      <TableCell><StatusBadge status={a.status} /></TableCell>
                      <TableCell className="num text-right font-semibold">{fmtPKR(a.balance)}</TableCell>
                      <TableCell>
                        {a.status !== 'closed' ? (
                          <Button size="sm" variant="outline" onClick={() => toggleFreeze(a)}>
                            {a.status === 'frozen' ? 'Unfreeze' : 'Freeze'}
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                  {data.items.length === 0 ? <EmptyRow colSpan={6} message="No accounts match." /> : null}
                </TableBody>
              </Table>
              <Pager page={data.page} pageCount={data.pageCount} onChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function ManagerCustomers() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApi(
    () => mongoApi.get('/manager/customers', { params: { q, page } }).then((r) => r.data),
    [q, page]
  );

  return (
    <div className="animate-fade-in">
      <PageHeader title="Branch Customers" subtitle="Customers who own at least one account at your branch." />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <input className="h-9 w-64 rounded-md border bg-background px-2 text-sm" placeholder="Search name…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <span className="text-xs text-muted-foreground">{data?.total ?? 0} customer(s)</span>
        </CardHeader>
        <CardContent className="p-0">
          {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorNote error={error} /></div> : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Phones</TableHead>
                    <TableHead>KYC</TableHead>
                    <TableHead>Risk</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((c) => (
                    <TableRow key={c.customerNo}>
                      <TableCell>
                        <span className="font-semibold">{c.name}</span>
                        <span className="block text-xs text-muted-foreground">#{c.customerNo}</span>
                      </TableCell>
                      <TableCell>{c.email}</TableCell>
                      <TableCell className="max-w-[220px] truncate text-muted-foreground">{c.phones.map((p) => `${p.number} (${p.type})`).join(', ')}</TableCell>
                      <TableCell><StatusBadge status={c.kycStatus.toLowerCase()} /></TableCell>
                      <TableCell>{c.riskLevel}</TableCell>
                    </TableRow>
                  ))}
                  {data.items.length === 0 ? <EmptyRow colSpan={5} message="No customers match." /> : null}
                </TableBody>
              </Table>
              <Pager page={data.page} pageCount={data.pageCount} onChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function ManagerTransactions() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApi(
    () => mongoApi.get('/manager/transactions', { params: { q, type, page } }).then((r) => r.data),
    [q, type, page]
  );

  return (
    <div className="animate-fade-in">
      <PageHeader title="Branch Transactions" subtitle="Every deposit, withdrawal and transfer recorded at your branch." />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <div className="flex flex-wrap gap-2">
            <input className="h-9 w-64 rounded-md border bg-background px-2 text-sm" placeholder="Initiator or note…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <select className="h-9 rounded-md border bg-background px-2 text-sm" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="All">All types</option><option>Deposit</option><option>Withdrawal</option><option>Transfer</option>
            </select>
          </div>
          <span className="text-xs text-muted-foreground">{data?.total ?? 0} row(s)</span>
        </CardHeader>
        <CardContent className="p-0">
          {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorNote error={error} /></div> : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead><TableHead>Account</TableHead><TableHead>Type</TableHead>
                    <TableHead>Initiator</TableHead><TableHead>Channel</TableHead><TableHead>Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((t) => (
                    <TableRow key={t.transactionNo}>
                      <TableCell className="font-medium">#{t.transactionNo}</TableCell>
                      <TableCell>#{t.accountNo}</TableCell>
                      <TableCell><TransactionBadge type={t.type} /></TableCell>
                      <TableCell>{t.initiator?.name} <span className="text-xs capitalize text-muted-foreground">({t.initiator?.kind})</span></TableCell>
                      <TableCell>{t.channel}</TableCell>
                      <TableCell className="text-muted-foreground">{fmtDate(t.date)}</TableCell>
                      <TableCell className="num text-right font-semibold">{fmtPKR(t.amount)}</TableCell>
                    </TableRow>
                  ))}
                  {data.items.length === 0 ? <EmptyRow colSpan={7} /> : null}
                </TableBody>
              </Table>
              <Pager page={data.page} pageCount={data.pageCount} onChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function ManagerLoans() {
  const [status, setStatus] = useState('pending');
  const [remarks, setRemarks] = useState('');
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState(null);
  const [actionError, setActionError] = useState(null);
  const { data, loading, error, run } = useApi(
    () => mongoApi.get('/manager/loans', { params: { status } }).then((r) => r.data),
    [status]
  );

  const decide = async (loan, decision) => {
    setActionError(null);
    try {
      await mongoApi.post(`/manager/loans/${loan.loanNo}/decision`, { decision, remarks });
      setMessage(`Loan ${loan.loanNo} ${decision}.`);
      setSelected(null);
      setRemarks('');
      await run();
    } catch (err) {
      setActionError(err?.response?.data?.message || err.message);
    }
  };

  const disburse = async (loan) => {
    setActionError(null);
    try {
      await mongoApi.post(`/manager/loans/${loan.loanNo}/disburse`);
      setMessage(`Loan ${loan.loanNo} disbursed to the borrower's account.`);
      await run();
    } catch (err) {
      setActionError(err?.response?.data?.message || err.message);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Loan Approvals"
        subtitle="Review applications for your branch, approve or reject them, then disburse."
        actions={
          <select className="h-9 rounded-md border bg-background px-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="pending">Pending</option><option value="approved">Approved</option>
            <option value="active">Active</option><option value="repaid">Repaid</option>
            <option value="rejected">Rejected</option><option value="All">All</option>
          </select>
        }
      />
      {message ? <p className="mb-3 text-sm text-emerald-600">{message}</p> : null}
      <ErrorNote error={actionError} />
      <Card>
        <CardContent className="p-0">
          {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorNote error={error} /></div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loan</TableHead><TableHead>Borrower</TableHead><TableHead>Purpose</TableHead>
                  <TableHead className="text-right">Principal</TableHead><TableHead className="text-right">Outstanding</TableHead>
                  <TableHead>Status</TableHead><TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((l) => (
                  <TableRow key={l.loanNo}>
                    <TableCell className="font-semibold">#{l.loanNo}</TableCell>
                    <TableCell>{l.borrowerName}</TableCell>
                    <TableCell>{l.purpose}</TableCell>
                    <TableCell className="num text-right">{fmtPKR(l.principal)}</TableCell>
                    <TableCell className="num text-right">{fmtPKR(l.outstanding)}</TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {l.status === 'pending' ? (
                          <>
                            <Button size="sm" onClick={() => setSelected({ loan: l, decision: 'approved' })}>Approve</Button>
                            <Button size="sm" variant="outline" onClick={() => setSelected({ loan: l, decision: 'rejected' })}>Reject</Button>
                          </>
                        ) : null}
                        {l.status === 'approved' ? <Button size="sm" variant="outline" onClick={() => disburse(l)}>Disburse</Button> : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {data.length === 0 ? <EmptyRow colSpan={7} message="No loans in this status." /> : null}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border bg-background p-5 shadow-xl">
            <h3 className="font-semibold capitalize">{selected.decision} loan #{selected.loan.loanNo}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Borrower {selected.loan.borrowerName} · {fmtPKR(selected.loan.principal)} · {selected.loan.termMonths} months
            </p>
            <textarea className="mt-3 h-20 w-full rounded-md border bg-background p-2 text-sm" placeholder="Remarks (optional)" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelected(null)}>Cancel</Button>
              <Button size="sm" onClick={() => decide(selected.loan, selected.decision)}>Confirm {selected.decision}</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ManagerStaff() {
  const { data, loading, error } = useApi(() => mongoApi.get('/manager/staff').then((r) => r.data));
  if (loading) return <Loading label="Loading staff…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Branch Staff" subtitle="Employees assigned to your branch." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((e) => (
          <Card key={e.employeeNo}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">{e.name}</CardTitle>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">#{e.employeeNo}</span>
              </div>
              <p className="text-xs text-muted-foreground">{e.jobTitle} · {e.branchName}</p>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="flex items-center gap-2 text-muted-foreground"><Building2 className="h-3.5 w-3.5" />{e.email}</p>
              <p className="flex items-center gap-2 text-muted-foreground"><Users className="h-3.5 w-3.5" />Role: {e.role}</p>
              <p className="num flex items-center gap-2 text-muted-foreground"><CreditCard className="h-3.5 w-3.5" />Salary: {fmtPKR(e.salary)}</p>
              <p className="flex items-center gap-2 text-muted-foreground"><ArrowLeftRight className="h-3.5 w-3.5" />Hired: {fmtDate(e.hireDate)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
