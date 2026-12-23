import { useState } from 'react';
import {
  Building2,
  CreditCard,
  Landmark,
  ScrollText,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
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

export function AdminDashboard() {
  const { data, loading, error } = useApi(() => mongoApi.get('/admin/overview').then((r) => r.data));
  if (loading) return <Loading label="Loading bank-wide overview…" />;
  if (error) return <ErrorNote error={error} />;
  const s = data.stats;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Global Overview" subtitle="Every branch, account, customer and loan in one place." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi label="Total Deposits" value={fmtPKR(s.totalBalance)} hint={`${s.accounts} accounts`} icon={Wallet} tone="teal" />
        <Kpi label="Branches" value={s.branches} hint="Nationwide network" icon={Building2} tone="sky" />
        <Kpi label="Customers" value={s.customers} hint={`${s.transactions} transactions recorded`} icon={Users} tone="violet" />
        <Kpi label="Loan Book" value={fmtPKR(s.loanOutstanding)} hint={`${s.loanCount} loans`} icon={Landmark} tone="amber" />
        <Kpi label="Accounts" value={s.accounts} hint="Savings + checking" icon={CreditCard} tone="sky" />
        <Kpi label="Transactions" value={s.transactions} hint="All-time log entries" icon={ScrollText} tone="teal" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3"><CardTitle>Branch performance</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Branch</TableHead><TableHead>City</TableHead><TableHead>Manager</TableHead>
                  <TableHead className="text-right">Accounts</TableHead><TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.branches.map((b) => (
                  <TableRow key={b.branchId}>
                    <TableCell className="font-medium">{b.name}</TableCell>
                    <TableCell>{b.address.city}</TableCell>
                    <TableCell className="text-muted-foreground">{b.managerName}</TableCell>
                    <TableCell className="num text-right">{b.accounts}</TableCell>
                    <TableCell className="num text-right font-semibold">{fmtPKR(b.totalBalance)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle>Users by role</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {data.usersByRole.map((u) => (
                <div key={u.role} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span className="capitalize">{u.role}</span>
                  <span className="num font-semibold">{u.count}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3"><CardTitle>Loans by status</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {data.loansByStatus.map((l) => (
                <div key={l.status} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span className="capitalize">{l.status}</span>
                  <span className="num font-semibold">{l.count} · {fmtPKR(l.outstanding)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader className="pb-3"><CardTitle>Recent audit activity</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>When</TableHead><TableHead>Actor</TableHead><TableHead>Role</TableHead><TableHead>Action</TableHead><TableHead>Detail</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {data.recentAudit.map((a) => (
                <TableRow key={a._id}>
                  <TableCell className="text-muted-foreground">{fmtDate(a.createdAt)}</TableCell>
                  <TableCell>{a.actorEmail}</TableCell>
                  <TableCell className="capitalize">{a.actorRole}</TableCell>
                  <TableCell><span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{a.action}</span></TableCell>
                  <TableCell className="text-muted-foreground">{a.detail}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminBranches() {
  const [form, setForm] = useState({ branchCode: '', name: '', street: '', city: '', postalCode: '', phone: '' });
  const [message, setMessage] = useState(null);
  const [formError, setFormError] = useState(null);
  const { data, loading, error, run } = useApi(() => mongoApi.get('/admin/branches').then((r) => r.data));

  const submit = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      await mongoApi.post('/admin/branches', {
        branchCode: form.branchCode.toUpperCase(),
        name: form.name,
        phone: form.phone,
        address: { street: form.street, city: form.city, postalCode: form.postalCode },
      });
      setMessage(`Branch ${form.name} created.`);
      setForm({ branchCode: '', name: '', street: '', city: '', postalCode: '', phone: '' });
      await run();
    } catch (err) {
      setFormError(err?.response?.data?.message || err.message);
    }
  };

  if (loading) return <Loading label="Loading branches…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Branch Management" subtitle="Create and review the bank's branch network." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3"><CardTitle>Add branch</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-2.5" onSubmit={submit}>
              <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Branch code (e.g. ISB-02)" value={form.branchCode} onChange={(e) => setForm({ ...form, branchCode: e.target.value })} />
              <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Branch name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Street" value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input required className="h-9 rounded-md border bg-background px-2 text-sm" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                <input className="h-9 rounded-md border bg-background px-2 text-sm" placeholder="Postal code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
              </div>
              <input className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <Button type="submit" className="w-full">Create branch</Button>
            </form>
            {message ? <p className="mt-3 text-sm text-emerald-600">{message}</p> : null}
            {formError ? <div className="mt-3"><ErrorNote error={formError} /></div> : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3"><CardTitle>All branches</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow><TableHead>ID</TableHead><TableHead>Code</TableHead><TableHead>Branch</TableHead><TableHead>City</TableHead><TableHead>Manager</TableHead><TableHead>Phone</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {data.map((b) => (
                  <TableRow key={b.branchId}>
                    <TableCell>{b.branchId}</TableCell>
                    <TableCell className="font-mono text-xs">{b.branchCode}</TableCell>
                    <TableCell className="font-medium">{b.name}</TableCell>
                    <TableCell>{b.address.city}</TableCell>
                    <TableCell className="text-muted-foreground">{b.managerName}</TableCell>
                    <TableCell className="text-muted-foreground">{b.phone}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AdminEmployees() {
  const [form, setForm] = useState({ personId: '', branchId: '', jobTitle: '', role: 'teller', salary: '100000' });
  const [message, setMessage] = useState(null);
  const [formError, setFormError] = useState(null);
  const { data, loading, error, run } = useApi(() => mongoApi.get('/admin/employees').then((r) => r.data));

  const submit = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      await mongoApi.post('/admin/employees', {
        personId: Number(form.personId),
        branchId: Number(form.branchId),
        jobTitle: form.jobTitle,
        role: form.role,
        salary: Number(form.salary),
      });
      setMessage('Employee created.');
      setForm({ ...form, personId: '', jobTitle: '' });
      await run();
    } catch (err) {
      setFormError(err?.response?.data?.message || err.message);
    }
  };

  if (loading) return <Loading label="Loading employees…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Employees" subtitle="Staff across all branches." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3"><CardTitle>Add employee</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-2.5" onSubmit={submit}>
              <input required type="number" className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Person ID (see people table)" value={form.personId} onChange={(e) => setForm({ ...form, personId: e.target.value })} />
              <input required type="number" className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Branch ID (1-6)" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} />
              <input required className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Job title" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
              <select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="teller">Teller</option><option value="loan_officer">Loan officer</option><option value="manager">Manager</option>
              </select>
              <input type="number" className="h-9 w-full rounded-md border bg-background px-2 text-sm" placeholder="Salary" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
              <Button type="submit" className="w-full">Create employee</Button>
            </form>
            {message ? <p className="mt-3 text-sm text-emerald-600">{message}</p> : null}
            {formError ? <div className="mt-3"><ErrorNote error={formError} /></div> : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3"><CardTitle>All employees</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow><TableHead>No</TableHead><TableHead>Name</TableHead><TableHead>Branch</TableHead><TableHead>Job</TableHead><TableHead>Role</TableHead><TableHead className="text-right">Salary</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {data.map((e) => (
                  <TableRow key={e.employeeNo}>
                    <TableCell>{e.employeeNo}</TableCell>
                    <TableCell className="font-medium">{e.name}</TableCell>
                    <TableCell>{e.branchName}</TableCell>
                    <TableCell>{e.jobTitle}</TableCell>
                    <TableCell className="capitalize">{e.role}</TableCell>
                    <TableCell className="num text-right">{fmtPKR(e.salary)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AdminCustomers() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApi(
    () => mongoApi.get('/admin/customers', { params: { q, page } }).then((r) => r.data),
    [q, page]
  );

  if (loading && !data) return <Loading label="Loading customers…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Customers" subtitle="Every customer profile in the bank." />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <input className="h-9 w-64 rounded-md border bg-background px-2 text-sm" placeholder="Search name or e-mail…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <span className="text-xs text-muted-foreground">{data.total} customer(s)</span>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Customer</TableHead><TableHead>E-mail</TableHead><TableHead>City</TableHead><TableHead>Phones</TableHead><TableHead>KYC</TableHead><TableHead>Risk</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((c) => (
                <TableRow key={c.customerNo}>
                  <TableCell><span className="font-semibold">{c.name}</span><span className="block text-xs text-muted-foreground">#{c.customerNo}</span></TableCell>
                  <TableCell>{c.email}</TableCell>
                  <TableCell>{c.address?.city}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">{c.phones.map((p) => `${p.number} (${p.type})`).join(', ')}</TableCell>
                  <TableCell><StatusBadge status={c.kycStatus.toLowerCase()} /></TableCell>
                  <TableCell>{c.riskLevel}</TableCell>
                </TableRow>
              ))}
              {data.items.length === 0 ? <EmptyRow colSpan={6} message="No customers match." /> : null}
            </TableBody>
          </Table>
          <Pager page={data.page} pageCount={data.pageCount} onChange={setPage} />
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminAccounts() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState(null);
  const { data, loading, error, run } = useApi(
    () => mongoApi.get('/admin/accounts', { params: { q, status, page } }).then((r) => r.data),
    [q, status, page]
  );

  const changeStatus = async (account, next) => {
    await mongoApi.patch(`/admin/accounts/${account.accountNo}/status`, { status: next });
    setMessage(`Account ${account.accountNo} set to ${next}.`);
    await run();
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="All Accounts" subtitle="Every savings and checking account across the bank." />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <div className="flex flex-wrap gap-2">
            <input className="h-9 w-60 rounded-md border bg-background px-2 text-sm" placeholder="Account no or owner…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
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
                  <TableRow><TableHead>Account</TableHead><TableHead>Branch</TableHead><TableHead>Type</TableHead><TableHead>Owners</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Balance</TableHead><TableHead /></TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((a) => (
                    <TableRow key={a.accountNo}>
                      <TableCell className="font-semibold">#{a.accountNo}</TableCell>
                      <TableCell>{a.branchName}</TableCell>
                      <TableCell>{a.typeLabel}</TableCell>
                      <TableCell className="max-w-[200px] truncate text-muted-foreground">{a.owners.map((o) => o.name).join(', ')}</TableCell>
                      <TableCell><StatusBadge status={a.status} /></TableCell>
                      <TableCell className="num text-right font-semibold">{fmtPKR(a.balance)}</TableCell>
                      <TableCell>
                        <select className="h-8 rounded-md border bg-background px-1 text-xs" value={a.status} onChange={(e) => changeStatus(a, e.target.value)}>
                          <option value="active">active</option><option value="frozen">frozen</option><option value="closed">closed</option>
                        </select>
                      </TableCell>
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

export function AdminLoans() {
  const [status, setStatus] = useState('All');
  const [message, setMessage] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);
  const { data, loading, error, run } = useApi(
    () => mongoApi.get('/admin/loans', { params: { status } }).then((r) => r.data),
    [status]
  );

  const decide = async (loan, decision) => {
    setActionError(null);
    try {
      await mongoApi.post(`/admin/loans/${loan.loanNo}/decision`, { decision, remarks: 'Administrator decision' });
      setMessage(`Loan ${loan.loanNo} ${decision}.`);
      await run();
    } catch (err) {
      setActionError(err?.response?.data?.message || err.message);
    }
  };
  const disburse = async (loan) => {
    setActionError(null);
    try {
      await mongoApi.post(`/admin/loans/${loan.loanNo}/disburse`);
      setMessage(`Loan ${loan.loanNo} disbursed.`);
      await run();
      return true;
    } catch (err) {
      setActionError(err?.response?.data?.message || err.message);
      return false;
    }
  };
  const reverse = async (loan) => {
    setActionError(null);
    try {
      await mongoApi.post(`/admin/loans/${loan.loanNo}/reverse-disbursement`);
      setMessage(`Loan ${loan.loanNo} disbursement reversed.`);
      await run();
      return true;
    } catch (err) {
      setActionError(err?.response?.data?.message || err.message);
      return false;
    }
  };
  const confirmAction = async () => {
    const pending = confirm;
    if (!pending || working) return;
    setWorking(true);
    const ok = pending.type === 'disburse' ? await disburse(pending.loan) : await reverse(pending.loan);
    setWorking(false);
    if (ok) setConfirm(null);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Loans"
        subtitle="Bank-wide loan portfolio with approval controls."
        actions={
          <select className="h-9 rounded-md border bg-background px-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="All">All</option><option value="pending">Pending</option><option value="approved">Approved</option>
            <option value="active">Active</option><option value="repaid">Repaid</option><option value="rejected">Rejected</option>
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
                <TableRow><TableHead>Loan</TableHead><TableHead>Borrower</TableHead><TableHead>Branch</TableHead><TableHead className="text-right">Principal</TableHead><TableHead className="text-right">Outstanding</TableHead><TableHead>Status</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {data.map((l) => (
                  <TableRow key={l.loanNo}>
                    <TableCell className="font-semibold">#{l.loanNo}</TableCell>
                    <TableCell>{l.borrowerName}</TableCell>
                    <TableCell>{l.branchName}</TableCell>
                    <TableCell className="num text-right">{fmtPKR(l.principal)}</TableCell>
                    <TableCell className="num text-right">{fmtPKR(l.outstanding)}</TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {l.status === 'pending' ? (
                          <>
                            <Button size="sm" onClick={() => decide(l, 'approved')}>Approve</Button>
                            <Button size="sm" variant="outline" onClick={() => decide(l, 'rejected')}>Reject</Button>
                          </>
                        ) : null}
                        {l.status === 'approved' ? <Button size="sm" variant="outline" onClick={() => { setActionError(null); setConfirm({ type: 'disburse', loan: l }); }}>Disburse</Button> : null}
                        {l.status === 'active' && (l.payments || []).length === 0 && l.outstanding === l.principal ? (
                          <Button size="sm" variant="destructive" onClick={() => { setActionError(null); setConfirm({ type: 'reverse', loan: l }); }}>Reverse</Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {data.length === 0 ? <EmptyRow colSpan={7} /> : null}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {confirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border bg-background p-5 shadow-xl">
            <h3 className="font-semibold">
              {confirm.type === 'disburse' ? 'Disburse' : 'Reverse disbursement of'} loan #{confirm.loan.loanNo}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Borrower {confirm.loan.borrowerName} · {fmtPKR(confirm.loan.principal)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {confirm.type === 'disburse'
                ? 'The principal will be credited to the borrower’s active account.'
                : 'The principal will be debited from the borrower’s account and the loan will return to approved. The reversal is recorded in the ledger and audit log.'}
            </p>
            <ErrorNote error={actionError} />
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" disabled={working} onClick={() => setConfirm(null)}>Cancel</Button>
              <Button
                type="button"
                size="sm"
                variant={confirm.type === 'reverse' ? 'destructive' : 'default'}
                disabled={working}
                onClick={confirmAction}
              >
                {working ? 'Working…' : 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminUsers() {
  const [role, setRole] = useState('All');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState(null);
  const { data, loading, error, run } = useApi(
    () => mongoApi.get('/admin/users', { params: { role, q, page } }).then((r) => r.data),
    [role, q, page]
  );

  const update = async (user, patch) => {
    try {
      await mongoApi.patch(`/admin/users/${user.id}`, patch);
      setMessage(`${user.email}: ${Object.entries(patch).map(([k, v]) => `${k}=${v}`).join(', ')}.`);
      await run();
    } catch (err) {
      setMessage(err?.response?.data?.message || err.message);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Users & Roles" subtitle="Every login in the system, with its role and status." />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <div className="flex flex-wrap gap-2">
            <input className="h-9 w-60 rounded-md border bg-background px-2 text-sm" placeholder="Search e-mail…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <select className="h-9 rounded-md border bg-background px-2 text-sm" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
              <option value="All">All roles</option><option value="admin">Admin</option><option value="manager">Manager</option><option value="teller">Teller</option><option value="customer">Customer</option>
            </select>
          </div>
          <span className="text-xs text-muted-foreground">{data?.total ?? 0} user(s)</span>
        </CardHeader>
        <CardContent className="p-0">
          {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorNote error={error} /></div> : (
            <>
              {message ? <p className="px-4 pt-3 text-sm text-emerald-600">{message}</p> : null}
              <Table>
                <TableHeader>
                  <TableRow><TableHead>User</TableHead><TableHead>Role</TableHead><TableHead>Branch</TableHead><TableHead>Status</TableHead><TableHead>Last login</TableHead><TableHead /></TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell><span className="font-medium">{u.name}</span><span className="block text-xs text-muted-foreground">{u.email}</span></TableCell>
                      <TableCell>
                        <select className="h-8 rounded-md border bg-background px-1 text-xs capitalize" value={u.role} onChange={(e) => update(u, { role: e.target.value })}>
                          <option value="admin">admin</option><option value="manager">manager</option><option value="teller">teller</option><option value="customer">customer</option>
                        </select>
                      </TableCell>
                      <TableCell>{u.branchId ?? '—'}</TableCell>
                      <TableCell><StatusBadge status={u.active ? 'active' : 'closed'} /></TableCell>
                      <TableCell className="text-muted-foreground">{u.lastLoginAt ? fmtDate(u.lastLoginAt) : 'Never'}</TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => update(u, { active: !u.active })}>{u.active ? 'Disable' : 'Enable'}</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {data.items.length === 0 ? <EmptyRow colSpan={6} /> : null}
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

export function AdminAuditLogs() {
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('All');
  const { data, loading, error } = useApi(
    () => mongoApi.get('/admin/audit-logs', { params: { page, role } }).then((r) => r.data),
    [page, role]
  );

  if (loading && !data) return <Loading label="Loading audit logs…" />;
  if (error) return <ErrorNote error={error} />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Audit Logs"
        subtitle="Sensitive actions recorded by the API."
        actions={
          <select className="h-9 rounded-md border bg-background px-2 text-sm" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
            <option value="All">All roles</option><option value="admin">Admin</option><option value="manager">Manager</option>
            <option value="teller">Teller</option><option value="customer">Customer</option><option value="system">System</option>
          </select>
        }
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>When</TableHead><TableHead>Actor</TableHead><TableHead>Role</TableHead><TableHead>Action</TableHead><TableHead>Entity</TableHead><TableHead>Detail</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((a) => (
                <TableRow key={a._id}>
                  <TableCell className="text-muted-foreground">{fmtDate(a.createdAt)}</TableCell>
                  <TableCell>{a.actorEmail}</TableCell>
                  <TableCell className="capitalize">{a.actorRole}</TableCell>
                  <TableCell><span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{a.action}</span></TableCell>
                  <TableCell className="text-muted-foreground">{a.entity} {a.entityId ? `#${a.entityId}` : ''}</TableCell>
                  <TableCell className="max-w-[320px] truncate text-muted-foreground" title={a.detail}>{a.detail}</TableCell>
                </TableRow>
              ))}
              {data.items.length === 0 ? <EmptyRow colSpan={6} /> : null}
            </TableBody>
          </Table>
          <Pager page={data.page} pageCount={data.pageCount} onChange={setPage} />
        </CardContent>
      </Card>
    </div>
  );
}
