import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  CreditCard,
  Landmark,
  Users,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TransactionBadge } from '@/components/Badges';
import { fmtDate, fmtPKR } from '@/lib/utils';
import mongoApi from '../../api';
import { useApi } from '@/hooks/useApi';
import {
  ErrorNote,
  Kpi,
  Loading,
  PageHeader,
  Pager,
  StatusBadge,
  SuccessNote,
} from '../../components/common';

export function CustomerDashboard() {
  const { data, loading, error } = useApi(() => mongoApi.get('/me/summary').then((r) => r.data));

  if (loading) return <Loading label="Loading your dashboard…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={`Welcome back, ${data.name.split(' ')[0]}`}
        subtitle="A snapshot of your accounts, activity and loans."
        actions={
          <>
            <Button asChild size="sm"><Link to="/bank/customer/transfer"><ArrowLeftRight className="h-3.5 w-3.5" />Transfer</Link></Button>
            <Button asChild size="sm" variant="outline"><Link to="/bank/customer/loans">Loans</Link></Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Balance" value={fmtPKR(data.totalBalance)} hint={data.customerNo ? `Customer #${data.customerNo}` : ''} icon={Wallet} tone="teal" />
        <Kpi label="Accounts" value={data.accounts.length} hint={`${data.savingsCount} savings · ${data.checkingCount} checking`} icon={CreditCard} tone="sky" />
        <Kpi label="Loans" value={data.loans.length} hint={`${data.loans.filter((l) => l.status === 'active').length} active`} icon={Landmark} tone="amber" />
        <Kpi label="Unread Notifications" value={data.unreadNotifications} hint="Open the notifications page" icon={Bell} tone="violet" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle>Recent activity</CardTitle>
            <Link to="/bank/customer/accounts" className="text-xs font-medium text-accent-foreground hover:underline">
              View accounts
            </Link>
          </CardHeader>
          <CardContent className="p-0">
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
                {data.recentTransactions.map((t) => (
                  <TableRow key={t.transactionNo}>
                    <TableCell className="font-medium">#{t.accountNo}</TableCell>
                    <TableCell><TransactionBadge type={t.type} /></TableCell>
                    <TableCell className="max-w-[150px] truncate">{t.initiator?.name}</TableCell>
                    <TableCell className="text-muted-foreground">{fmtDate(t.date)}</TableCell>
                    <TableCell className="num text-right font-semibold">{fmtPKR(t.amount)}</TableCell>
                  </TableRow>
                ))}
                {data.recentTransactions.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No transactions yet.</TableCell></TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle>My accounts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.accounts.map((a) => (
              <Link
                key={a.accountNo}
                to={`/bank/customer/accounts/${a.accountNo}`}
                className="flex items-center justify-between gap-2 rounded-md border p-3 text-sm transition-colors hover:bg-muted/50"
              >
                <span className="min-w-0">
                  <span className="block font-semibold">#{a.accountNo}</span>
                  <span className="block text-xs text-muted-foreground">{a.branchName} · {a.typeLabel}</span>
                </span>
                <span className="num shrink-0 font-semibold">{fmtPKR(a.balance)}</span>
              </Link>
            ))}
            {data.accounts.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No accounts.</p> : null}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="pb-3"><CardTitle>My loans</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loan</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.loans.map((l) => (
                <TableRow key={l.loanNo}>
                  <TableCell className="font-medium">#{l.loanNo}</TableCell>
                  <TableCell>{l.branchName}</TableCell>
                  <TableCell><StatusBadge status={l.status} /></TableCell>
                  <TableCell className="num text-right">{fmtPKR(l.outstanding)}</TableCell>
                </TableRow>
              ))}
              {data.loans.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">No loans.</TableCell></TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export function CustomerAccounts() {
  const { data, loading, error } = useApi(() => mongoApi.get('/me/accounts').then((r) => r.data));
  if (loading) return <Loading label="Loading accounts…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="My Accounts" subtitle="Open an account to see its transactions and download a statement." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((a) => (
          <Card key={a.accountNo} className="transition-shadow hover:shadow-md">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Account #{a.accountNo}</CardTitle>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-xs text-muted-foreground">{a.branchName} · {a.city}</p>
            </CardHeader>
            <CardContent>
              <p className="num text-2xl font-bold">{fmtPKR(a.balance)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant={a.type === 'savings' ? 'teal' : 'info'}>{a.typeLabel}</Badge>
                {a.type === 'savings' ? <span>{a.interestRate}% p.a.</span> : <span>{fmtPKR(a.overdraftLimit)} overdraft</span>}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {a.owners.map((o) => `${o.name} (${o.ownershipType})`).join(', ')}
              </p>
              <Button asChild variant="outline" size="sm" className="mt-3 w-full">
                <Link to={`/bank/customer/accounts/${a.accountNo}`}>View transactions</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CustomerAccountDetail() {
  const { accountNo } = useParams();
  const [page, setPage] = useState(1);
  const [type, setType] = useState('All');
  const { data, loading, error } = useApi(
    () => mongoApi.get(`/me/accounts/${accountNo}/transactions`, { params: { page, type, limit: 10 } }).then((r) => r.data),
    [accountNo, page, type]
  );

  if (loading && !data) return <Loading label="Loading account…" />;
  if (error) return <ErrorNote error={error} />;
  const account = data.account;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={`Account #${account.accountNo}`}
        subtitle={`${account.branchName} · ${account.city} · ${account.typeLabel}`}
        actions={
          <Button asChild variant="outline" size="sm">
            <a href={`/api/mongo/me/accounts/${account.accountNo}/statement.csv`} download>Download CSV statement</a>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Balance" value={fmtPKR(account.balance)} icon={Wallet} tone="teal" />
        <Kpi label="Status" value={account.status} icon={CreditCard} tone="sky" />
        <Kpi label={account.type === 'savings' ? 'Interest rate' : 'Overdraft limit'} value={account.type === 'savings' ? `${account.interestRate}%` : fmtPKR(account.overdraftLimit)} icon={Landmark} tone="amber" />
        <Kpi label="Owners" value={account.owners.length} hint={account.owners.map((o) => o.ownershipType).join(', ')} icon={Users} tone="violet" />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <CardTitle>Transactions</CardTitle>
          <div className="flex items-center gap-2">
            <select className="h-8 rounded-md border bg-background px-2 text-xs" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="All">All types</option>
              <option value="Deposit">Deposit</option>
              <option value="Withdrawal">Withdrawal</option>
              <option value="Transfer">Transfer</option>
            </select>
            <span className="text-xs text-muted-foreground">{data.total} rows</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Initiator</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Balance after</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((t) => (
                <TableRow key={t.transactionNo}>
                  <TableCell className="font-medium">#{t.transactionNo}</TableCell>
                  <TableCell className="text-muted-foreground">{fmtDate(t.date)}</TableCell>
                  <TableCell><TransactionBadge type={t.type} /></TableCell>
                  <TableCell>{t.initiator?.name}</TableCell>
                  <TableCell className="num text-right font-semibold">{fmtPKR(t.amount)}</TableCell>
                  <TableCell className="num text-right text-muted-foreground">{fmtPKR(t.balanceAfter)}</TableCell>
                </TableRow>
              ))}
              {data.items.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No transactions.</TableCell></TableRow>
              ) : null}
            </TableBody>
          </Table>
          <Pager page={data.page} pageCount={data.pageCount} onChange={setPage} />
        </CardContent>
      </Card>
    </div>
  );
}

export function CustomerTransfer() {
  const [form, setForm] = useState({ fromAccountNo: '', toAccountNo: '', amount: '', note: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data: accounts } = useApi(() => mongoApi.get('/me/accounts').then((r) => r.data));
  const { data: beneficiaries } = useApi(() => mongoApi.get('/me/beneficiaries').then((r) => r.data));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await mongoApi.post('/me/transfers', {
        fromAccountNo: Number(form.fromAccountNo),
        toAccountNo: Number(form.toAccountNo),
        amount: Number(form.amount),
        note: form.note,
      });
      setResult(r.data);
      setForm((f) => ({ ...f, amount: '', note: '' }));
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Transfer Money" subtitle="Move funds between your accounts or to any active account number." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3"><CardTitle>New transfer</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={submit}>
              <div className="space-y-1">
                <label className="text-xs font-medium">From account</label>
                <select required className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={form.fromAccountNo} onChange={(e) => setForm({ ...form, fromAccountNo: e.target.value })}>
                  <option value="">Select your account…</option>
                  {(accounts || []).map((a) => <option key={a.accountNo} value={a.accountNo}>#{a.accountNo} · {a.typeLabel} · {fmtPKR(a.balance)}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Destination account number</label>
                <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="e.g. 1010" value={form.toAccountNo} onChange={(e) => setForm({ ...form, toAccountNo: e.target.value })} />
                {(beneficiaries || []).length ? (
                  <p className="text-[11px] text-muted-foreground">
                    Beneficiaries: {beneficiaries.map((b) => `${b.name} (${b.accountNo})`).join(', ')}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Amount (PKR)</label>
                <input required type="number" min="1" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Note (optional)</label>
                <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
              </div>
              <Button type="submit" disabled={busy} className="w-full">{busy ? 'Processing…' : 'Send transfer'}</Button>
            </form>
            {error ? <div className="mt-3"><ErrorNote error={error} /></div> : null}
            {result ? (
              <div className="mt-3 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                Transfer completed. New balances: #{result.from.accountNo} {fmtPKR(result.from.balance)} → #{result.to.accountNo} {fmtPKR(result.to.balance)}.
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle>Your balances</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(accounts || []).map((a) => (
              <div key={a.accountNo} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <span>
                  <span className="block font-semibold">#{a.accountNo}</span>
                  <span className="text-xs text-muted-foreground">{a.branchName} · {a.typeLabel}</span>
                </span>
                <span className="num font-semibold">{fmtPKR(a.balance)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function CustomerLoans() {
  const [principal, setPrincipal] = useState('');
  const [term, setTerm] = useState('36');
  const [purpose, setPurpose] = useState('Personal');
  const [payLoan, setPayLoan] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const { data, loading, error: loadError, run } = useApi(() => mongoApi.get('/me/loans').then((r) => r.data));

  const apply = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await mongoApi.post('/me/loans', { principal: Number(principal), termMonths: Number(term), purpose });
      setPrincipal('');
      setMessage('Loan application submitted. A branch manager will review it.');
      await run();
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    }
  };

  const pay = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await mongoApi.post(`/me/loans/${payLoan.loanNo}/pay`, { amount: Number(payAmount) });
      setMessage(`Payment of PKR ${Number(payAmount).toLocaleString()} recorded for loan ${payLoan.loanNo}.`);
      setPayLoan(null);
      setPayAmount('');
      await run();
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    }
  };

  if (loading) return <Loading label="Loading loans…" />;
  if (loadError) return <ErrorNote error={loadError} />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="My Loans" subtitle="Apply for a loan, track its status and make repayments." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3"><CardTitle>Apply for a loan</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={apply}>
              <div className="space-y-1">
                <label className="text-xs font-medium">Amount (PKR)</label>
                <input required type="number" min="1000" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={principal} onChange={(e) => setPrincipal(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Term (months)</label>
                <select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={term} onChange={(e) => setTerm(e.target.value)}>
                  {[12, 24, 36, 48, 60].map((t) => <option key={t} value={t}>{t} months</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Purpose</label>
                <select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                  {['Personal', 'Home renovation', 'Vehicle', 'Education', 'Medical', 'Business'].map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <Button type="submit" className="w-full">Submit application</Button>
            </form>
            <div className="mt-3 space-y-2">
              <ErrorNote error={error} />
              <SuccessNote message={message} />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3"><CardTitle>Loan history</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loan</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Principal</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((l) => (
                  <TableRow key={l.loanNo}>
                    <TableCell className="font-medium">#{l.loanNo}</TableCell>
                    <TableCell>{l.branchName}</TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
                    <TableCell className="num text-right">{fmtPKR(l.principal)}</TableCell>
                    <TableCell className="num text-right">{fmtPKR(l.outstanding)}</TableCell>
                    <TableCell>
                      {['active', 'approved'].includes(l.status) ? (
                        <Button size="sm" variant="outline" onClick={() => setPayLoan(l)}>Repay</Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
                {data.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No loans yet.</TableCell></TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {payLoan ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl border bg-background p-5 shadow-xl">
            <h3 className="font-semibold">Repay loan #{payLoan.loanNo}</h3>
            <p className="mt-1 text-sm text-muted-foreground">Outstanding: {fmtPKR(payLoan.outstanding)}</p>
            <form className="mt-4 space-y-3" onSubmit={pay}>
              <input required type="number" min="1" max={payLoan.outstanding} className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Amount" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setPayLoan(null)}>Cancel</Button>
                <Button type="submit" size="sm">Confirm payment</Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CustomerBeneficiaries() {
  const [form, setForm] = useState({ name: '', bankName: 'PakBank', accountNo: '', nickname: '' });
  const [error, setError] = useState(null);
  const { data, loading, error: loadError, run } = useApi(() => mongoApi.get('/me/beneficiaries').then((r) => r.data));

  const add = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await mongoApi.post('/me/beneficiaries', form);
      setForm({ name: '', bankName: 'PakBank', accountNo: '', nickname: '' });
      await run();
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    }
  };

  const remove = async (id) => {
    await mongoApi.delete(`/me/beneficiaries/${id}`);
    await run();
  };

  if (loading) return <Loading label="Loading beneficiaries…" />;
  if (loadError) return <ErrorNote error={loadError} />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Beneficiaries" subtitle="Saved contacts for faster transfers." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3"><CardTitle>Add beneficiary</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={add}>
              <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Beneficiary name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Account number" value={form.accountNo} onChange={(e) => setForm({ ...form, accountNo: e.target.value })} />
              <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Bank name" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
              <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Nickname (optional)" value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
              <Button type="submit" className="w-full">Save beneficiary</Button>
            </form>
            <div className="mt-3"><ErrorNote error={error} /></div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3"><CardTitle>Saved beneficiaries</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Bank</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Nickname</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((b) => (
                  <TableRow key={b.beneficiaryId}>
                    <TableCell className="font-medium">{b.name}</TableCell>
                    <TableCell>{b.bankName}</TableCell>
                    <TableCell className="font-mono text-xs">{b.accountNo}</TableCell>
                    <TableCell className="text-muted-foreground">{b.nickname || '—'}</TableCell>
                    <TableCell><Button variant="ghost" size="sm" onClick={() => remove(b.beneficiaryId)}>Remove</Button></TableCell>
                  </TableRow>
                ))}
                {data.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No beneficiaries saved.</TableCell></TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function CustomerNotifications() {
  const { data, loading, error, run } = useApi(() => mongoApi.get('/me/notifications').then((r) => r.data));

  const markAll = async () => {
    await mongoApi.patch('/me/notifications/read-all');
    await run();
  };
  const markOne = async (id) => {
    await mongoApi.patch(`/me/notifications/${id}/read`);
    await run();
  };

  if (loading) return <Loading label="Loading notifications…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Notifications"
        subtitle="Updates about your accounts, transfers and loans."
        actions={<Button variant="outline" size="sm" onClick={markAll}>Mark all as read</Button>}
      />
      <div className="space-y-2">
        {data.map((n) => (
          <div key={n._id} className={`flex items-start justify-between gap-3 rounded-lg border p-4 ${n.read ? 'bg-card' : 'bg-accent/40'}`}>
            <div>
              <p className="text-sm font-semibold">{n.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{fmtDate(n.createdAt)}</p>
            </div>
            {!n.read ? <Button variant="ghost" size="sm" onClick={() => markOne(n._id)}>Mark read</Button> : <Badge variant="secondary">Read</Badge>}
          </div>
        ))}
        {data.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No notifications.</p> : null}
      </div>
    </div>
  );
}

export function CustomerProfile() {
  const { data, loading, error, run } = useApi(() => mongoApi.get('/me/profile').then((r) => r.data));
  const [form, setForm] = useState(null);
  const [phone, setPhone] = useState({ number: '', type: 'Mobile' });
  const [message, setMessage] = useState(null);

  if (loading) return <Loading label="Loading profile…" />;
  if (error) return <ErrorNote error={error} />;

  const customer = data.customer;
  const person = data.person;
  const current = form || {
    email: customer?.email || '',
    occupation: customer?.occupation || '',
    street: customer?.address?.street || '',
    city: customer?.address?.city || '',
    postalCode: customer?.address?.postalCode || '',
  };

  const save = async (e) => {
    e.preventDefault();
    await mongoApi.put('/me/profile', {
      email: current.email,
      occupation: current.occupation,
      address: { street: current.street, city: current.city, postalCode: current.postalCode },
    });
    setMessage('Profile updated.');
    await run();
  };

  const addPhone = async (e) => {
    e.preventDefault();
    await mongoApi.post('/me/phones', phone);
    setPhone({ number: '', type: 'Mobile' });
    await run();
  };

  const removePhone = async (number) => {
    await mongoApi.delete(`/me/phones/${encodeURIComponent(number)}`);
    await run();
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="My Profile" subtitle={`${person?.firstName} ${person?.lastName} · Person #${person?.personId}`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3"><CardTitle>Contact details</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={save}>
              <div className="space-y-1">
                <label className="text-xs font-medium">E-mail</label>
                <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={current.email} onChange={(e) => setForm({ ...current, email: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Occupation</label>
                <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={current.occupation} onChange={(e) => setForm({ ...current, occupation: e.target.value })} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className="h-9 rounded-md border bg-background px-2 text-sm" placeholder="Street" value={current.street} onChange={(e) => setForm({ ...current, street: e.target.value })} />
                <input className="h-9 rounded-md border bg-background px-2 text-sm" placeholder="City" value={current.city} onChange={(e) => setForm({ ...current, city: e.target.value })} />
              </div>
              <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Postal code" value={current.postalCode} onChange={(e) => setForm({ ...current, postalCode: e.target.value })} />
              <Button type="submit">Save changes</Button>
            </form>
            {message ? <p className="mt-3 text-sm text-emerald-600">{message}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle>Phone numbers</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(customer?.phones || []).map((p) => (
                <div key={p.number} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span>
                    {p.number} <span className="text-xs text-muted-foreground">({p.type})</span>
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => removePhone(p.number)}>Remove</Button>
                </div>
              ))}
            </div>
            <form className="mt-4 flex flex-wrap gap-2" onSubmit={addPhone}>
              <input required className="h-9 min-w-[160px] flex-1 rounded-md border bg-background px-2 text-sm" placeholder="+92-300-0000000" value={phone.number} onChange={(e) => setPhone({ ...phone, number: e.target.value })} />
              <select className="h-9 rounded-md border bg-background px-2 text-sm" value={phone.type} onChange={(e) => setPhone({ ...phone, type: e.target.value })}>
                {['Mobile', 'Home', 'Work'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <Button type="submit" variant="outline">Add</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
