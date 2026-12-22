import { useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CreditCard, Search, UserPlus, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TransactionBadge } from '@/components/Badges';
import { fmtDate, fmtPKR } from '@/lib/utils';
import mongoApi from '../../api';
import { useApi } from '@/hooks/useApi';
import { ErrorNote, Kpi, Loading, PageHeader, StatusBadge } from '../../components/common';

export function TellerDashboard() {
  const { data, loading, error } = useApi(() => mongoApi.get('/teller/overview').then((r) => r.data));
  if (loading) return <Loading label="Loading counter overview…" />;
  if (error) return <ErrorNote error={error} />;
  const s = data.stats;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Counter Overview" subtitle={`${data.branch.name} · ${data.branch.address.city}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Branch Accounts" value={s.accounts} hint={`${s.activeAccounts} active`} icon={CreditCard} tone="sky" />
        <Kpi label="Branch Balance" value={fmtPKR(s.totalBalance)} hint="All accounts" icon={Wallet} tone="teal" />
        <Kpi label="Today's Transactions" value={s.todayCount} hint="Since midnight" icon={ArrowLeftRight} tone="amber" />
        <Kpi label="Today by Type" value={data.todayMix.length} hint={data.todayMix.map((t) => `${t.type}: ${t.count}`).join(' · ') || 'No activity yet'} icon={ArrowUpRight} tone="violet" />
      </div>

      <Card className="mt-6">
        <CardHeader className="pb-3"><CardTitle>Recent transactions at this branch</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>ID</TableHead><TableHead>Account</TableHead><TableHead>Type</TableHead><TableHead>Initiator</TableHead><TableHead>Channel</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {data.recentTransactions.map((t) => (
                <TableRow key={t.transactionNo}>
                  <TableCell className="font-medium">#{t.transactionNo}</TableCell>
                  <TableCell>#{t.accountNo}</TableCell>
                  <TableCell><TransactionBadge type={t.type} /></TableCell>
                  <TableCell>{t.initiator?.name}</TableCell>
                  <TableCell>{t.channel}</TableCell>
                  <TableCell className="text-muted-foreground">{fmtDate(t.date)}</TableCell>
                  <TableCell className="num text-right font-semibold">{fmtPKR(t.amount)}</TableCell>
                </TableRow>
              ))}
              {data.recentTransactions.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No transactions yet.</TableCell></TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function AccountLookup({ accountNo, setAccountNo, account, lookup, error }) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-medium">Account number</label>
      <div className="flex gap-2">
        <input
          className="h-9 flex-1 rounded-md border bg-background px-2 text-sm"
          placeholder="e.g. 1000"
          value={accountNo}
          onChange={(e) => setAccountNo(e.target.value.replace(/[^\d]/g, ''))}
        />
        <Button type="button" variant="outline" size="sm" onClick={lookup} disabled={!accountNo}>
          <Search className="h-3.5 w-3.5" /> Look up
        </Button>
      </div>
      {account ? (
        <div className="rounded-md border bg-muted/40 p-3 text-xs">
          <p className="font-semibold">#{account.accountNo} · {account.typeLabel} · <StatusBadge status={account.status} /></p>
          <p className="mt-1 text-muted-foreground">{account.branchName} · Balance {fmtPKR(account.balance)}</p>
          <p className="mt-1 text-muted-foreground">Owners: {account.owners.map((o) => `${o.name} (${o.ownershipType})`).join(', ')}</p>
        </div>
      ) : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export function TellerOperations() {
  const [accountNo, setAccountNo] = useState('');
  const [account, setAccount] = useState(null);
  const [lookupError, setLookupError] = useState(null);
  const [amount, setAmount] = useState('');
  const [toAccountNo, setToAccountNo] = useState('');
  const [note, setNote] = useState('');
  const [result, setResult] = useState(null);
  const [opError, setOpError] = useState(null);
  const [busy, setBusy] = useState(false);

  const lookup = async () => {
    setLookupError(null);
    setAccount(null);
    try {
      const r = await mongoApi.get(`/teller/accounts/${accountNo}`);
      setAccount(r.data);
    } catch (err) {
      setLookupError(err?.response?.data?.message || err.message);
    }
  };

  const submit = (kind) => async (e) => {
    e.preventDefault();
    setBusy(true);
    setOpError(null);
    setResult(null);
    try {
      const payload = { accountNo: Number(accountNo), amount: Number(amount), note };
      if (kind === 'transfer') payload.toAccountNo = Number(toAccountNo);
      const r = await mongoApi.post(`/teller/${kind}`, payload);
      setResult(`${kind} of ${fmtPKR(amount)} completed. ${r.data.balance !== undefined ? `New balance: ${fmtPKR(r.data.balance)}` : ''}`);
      setAmount('');
      setNote('');
      await lookup();
    } catch (err) {
      setOpError(err?.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Counter Operations" subtitle="Deposit, withdraw or transfer for a customer at your branch." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3"><CardTitle>Account lookup</CardTitle></CardHeader>
          <CardContent>
            <AccountLookup accountNo={accountNo} setAccountNo={setAccountNo} account={account} lookup={lookup} error={lookupError} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3"><CardTitle>Perform operation</CardTitle></CardHeader>
          <CardContent>
            <Tabs defaultValue="deposit">
              <TabsList>
                <TabsTrigger value="deposit"><ArrowDownLeft className="mr-1 h-3.5 w-3.5" />Deposit</TabsTrigger>
                <TabsTrigger value="withdraw"><ArrowUpRight className="mr-1 h-3.5 w-3.5" />Withdraw</TabsTrigger>
                <TabsTrigger value="transfer"><ArrowLeftRight className="mr-1 h-3.5 w-3.5" />Transfer</TabsTrigger>
              </TabsList>

              {['deposit', 'withdraw', 'transfer'].map((kind) => (
                <TabsContent key={kind} value={kind}>
                  <form className="space-y-3 pt-2" onSubmit={submit(kind)}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-medium">From account</label>
                        <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={accountNo} onChange={(e) => setAccountNo(e.target.value.replace(/[^\d]/g, ''))} />
                      </div>
                      {kind === 'transfer' ? (
                        <div className="space-y-1">
                          <label className="text-xs font-medium">To account</label>
                          <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={toAccountNo} onChange={(e) => setToAccountNo(e.target.value.replace(/[^\d]/g, ''))} />
                        </div>
                      ) : null}
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Amount (PKR)</label>
                        <input required type="number" min="1" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={amount} onChange={(e) => setAmount(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Note (optional)</label>
                        <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={note} onChange={(e) => setNote(e.target.value)} />
                      </div>
                    </div>
                    <Button type="submit" disabled={busy}>{busy ? 'Processing…' : `Post ${kind}`}</Button>
                  </form>
                </TabsContent>
              ))}
            </Tabs>

            <div className="mt-3 space-y-2">
              {result ? <p className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">{result}</p> : null}
              <ErrorNote error={opError} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function TellerOpenAccount() {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);
  const [type, setType] = useState('savings');
  const [initialDeposit, setInitialDeposit] = useState('0');
  const [extraOwner, setExtraOwner] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const { data: customers, loading } = useApi(
    () => mongoApi.get('/teller/customers', { params: { q } }).then((r) => r.data),
    [q]
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!selected) {
      setError('Select a customer first.');
      return;
    }
    setError(null);
    try {
      const r = await mongoApi.post('/teller/accounts', {
        customerNo: selected.customerNo,
        type,
        initialDeposit: Number(initialDeposit),
        extraOwnerPersonId: extraOwner ? Number(extraOwner) : null,
      });
      setMessage(`Account ${r.data.accountNo} opened for ${selected.name}.`);
      setSelected(null);
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Open Account" subtitle="Find a customer at your branch and open a savings or checking account." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3"><CardTitle>1. Find customer</CardTitle></CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input className="h-9 w-full rounded-md border bg-background pl-9 pr-2 text-sm" placeholder="Search by name…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {loading ? <p className="py-4 text-center text-sm text-muted-foreground">Searching…</p> : null}
              {(customers || []).map((c) => (
                <button
                  key={c.customerNo}
                  type="button"
                  onClick={() => setSelected(c)}
                  className={`flex w-full items-center justify-between rounded-md border p-2.5 text-left text-sm transition-colors hover:bg-muted/50 ${selected?.customerNo === c.customerNo ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/30' : ''}`}
                >
                  <span>
                    <span className="block font-semibold">{c.name}</span>
                    <span className="text-xs text-muted-foreground">#{c.customerNo} · {c.email}</span>
                  </span>
                  <UserPlus className="h-4 w-4 text-muted-foreground" />
                </button>
              ))}
              {!loading && (customers || []).length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">No customers match.</p> : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle>2. Account details</CardTitle></CardHeader>
          <CardContent>
            {selected ? (
              <p className="mb-3 rounded-md border bg-muted/40 p-3 text-sm">
                Opening for <strong>{selected.name}</strong> (customer #{selected.customerNo})
              </p>
            ) : (
              <p className="mb-3 text-sm text-muted-foreground">Select a customer on the left.</p>
            )}
            <form className="space-y-3" onSubmit={submit}>
              <div className="space-y-1">
                <label className="text-xs font-medium">Account type</label>
                <select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="savings">Savings (interest-bearing)</option>
                  <option value="checking">Checking (overdraft)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Initial deposit (PKR)</label>
                <input type="number" min="0" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={initialDeposit} onChange={(e) => setInitialDeposit(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Joint owner person ID (optional)</label>
                <input type="number" className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="e.g. 5" value={extraOwner} onChange={(e) => setExtraOwner(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Open account</Button>
            </form>
            {message ? <p className="mt-3 text-sm text-emerald-600">{message}</p> : null}
            {error ? <div className="mt-3"><ErrorNote error={error} /></div> : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
