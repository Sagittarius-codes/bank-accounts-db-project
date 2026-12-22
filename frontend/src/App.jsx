import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CreditCard,
  Database,
  Landmark,
  LayoutDashboard,
  RefreshCw,
  TerminalSquare,
  Users,
} from 'lucide-react';
import { fetchAccounts, fetchBranches, fetchCustomers, fetchLoans, fetchTransactions } from './api';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SourceSwitch } from '@/components/SourceSwitch';
import { ErrorBanner } from '@/components/ErrorBanner';
import { AccountDialog } from '@/components/AccountDialog';
import { OverviewView } from '@/views/OverviewView';
import { BranchesView } from '@/views/BranchesView';
import { AccountsView } from '@/views/AccountsView';
import { TransactionsView } from '@/views/TransactionsView';
import { CustomersView } from '@/views/CustomersView';
import { LoansView } from '@/views/LoansView';
import { DatabaseView } from '@/views/DatabaseView';
import { SqlPlaygroundView } from '@/views/SqlPlaygroundView';
import { cn } from '@/lib/utils';

const NAV = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    title: 'Dashboard overview',
    subtitle: 'Balances, accounts and recent activity across the bank.',
  },
  {
    id: 'branches',
    label: 'Branches',
    icon: Building2,
    title: 'Branches',
    subtitle: 'Branch network, managers and per-branch account drill-down.',
  },
  {
    id: 'accounts',
    label: 'Accounts',
    icon: CreditCard,
    title: 'Accounts',
    subtitle: 'Savings and checking accounts with owners and subtype details.',
  },
  {
    id: 'transactions',
    label: 'Transactions',
    icon: ArrowLeftRight,
    title: 'Transactions',
    subtitle: 'Deposit, withdrawal and transfer activity with initiators.',
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: Users,
    title: 'Customers',
    subtitle: 'Customer profiles, contact details and account ownership.',
  },
  {
    id: 'loans',
    label: 'Loans',
    icon: Landmark,
    title: 'Loans',
    subtitle: 'Loan portfolio by branch, borrower and interest rate.',
  },
  {
    id: 'database',
    label: 'Database',
    icon: Database,
    title: 'Database explorer',
    subtitle: 'Browse every table and view in the schema, with columns, keys and rows.',
  },
  {
    id: 'sql',
    label: 'SQL Playground',
    icon: TerminalSquare,
    title: 'SQL Playground',
    subtitle: 'Run SELECT, WITH, CREATE VIEW and DROP VIEW statements and inspect the results.',
  },
];

function formatApiError(err) {
  const data = err?.response?.data;
  if (data && (data.oraCode || data.message)) {
    return {
      title: data.oraCode ? `Database error (${data.oraCode})` : data.error || 'API error',
      detail: data.message,
    };
  }
  return {
    title: 'Connection error',
    detail:
      err?.message ||
      'Unable to reach the backend API. Make sure the Express server is running on port 5000.',
  };
}

function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

export default function App() {
  const [activeView, setActiveView] = useState('overview');
  const [city, setCity] = useState('All');

  const [branches, setBranches] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loans, setLoans] = useState([]);

  const [selectedAccount, setSelectedAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadData = useCallback(async (selectedCity) => {
    setLoading(true);
    setError(null);
    try {
      const [branchRows, accountRows, transactionRows, customerRows, loanRows] = await Promise.all([
        fetchBranches(),
        fetchAccounts(selectedCity),
        fetchTransactions(selectedCity),
        fetchCustomers(),
        fetchLoans(),
      ]);
      setBranches(branchRows);
      setAccounts(accountRows);
      setTransactions(transactionRows);
      setCustomers(customerRows);
      setLoans(loanRows);
      setLastUpdated(new Date());
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(city);
  }, [city, loadData]);

  const cities = useMemo(() => {
    const set = new Set(branches.map((b) => b.city).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [branches]);

  const filteredBranches = useMemo(
    () => (city === 'All' ? branches : branches.filter((b) => b.city === city)),
    [branches, city]
  );

  const meta = NAV.find((n) => n.id === activeView) || NAV[0];
  const hasData = accounts.length > 0 || branches.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight">PakBank</h1>
              <p className="text-[11px] text-muted-foreground">Oracle Database 23ai · Node.js Thin Mode · React</p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <SourceSwitch current="oracle" />
            <label className="flex items-center gap-2 text-xs text-muted-foreground" htmlFor="city-filter">
              <span className="hidden sm:inline">City</span>
              <Select
                id="city-filter"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-[140px]"
                aria-label="Filter by city"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All cities' : c}
                  </option>
                ))}
              </Select>
            </label>
            <Button variant="outline" size="sm" onClick={() => loadData(city)} disabled={loading}>
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <ThemeToggle />
          </div>
        </div>

        <nav className="scrollbar-thin flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
          {NAV.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={cn('nav-item w-auto shrink-0 whitespace-nowrap px-3 py-1.5', activeView === item.id && 'nav-item-active')}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1500px]">
        <aside className="sticky top-[65px] hidden h-[calc(100vh-65px)] w-60 shrink-0 flex-col border-r p-4 md:flex">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>
          <nav className="space-y-1">
            {NAV.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={cn('nav-item', activeView === item.id && 'nav-item-active')}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-auto space-y-3">
            <div className="rounded-lg border bg-card p-3">
              <p className="flex items-center gap-2 text-xs font-semibold">
                <Database className="h-3.5 w-3.5 text-teal-600" />
                Data source
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Oracle Database 23ai via the Express API. Use the source switch in the header to open the MongoDB banking app.
              </p>
            </div>
            <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
              COMSATS University Islamabad
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="page-title">{meta.title}</h2>
              <p className="page-subtitle">
                {meta.subtitle}
                {city !== 'All' ? ` Filtered to ${city}.` : ''}
              </p>
            </div>
            <p className="num text-xs text-muted-foreground">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Not loaded yet'}
            </p>
          </div>

          <ErrorBanner error={error} onRetry={() => loadData(city)} />

          {loading && !hasData ? (
            <PageSkeleton />
          ) : (
            <>
              {activeView === 'overview' && (
                <OverviewView
                  branches={filteredBranches}
                  accounts={accounts}
                  transactions={transactions}
                  loans={loans}
                  city={city}
                  onOpenAccount={setSelectedAccount}
                />
              )}
              {activeView === 'branches' && <BranchesView branches={filteredBranches} />}
              {activeView === 'accounts' && (
                <AccountsView accounts={accounts} onOpenAccount={setSelectedAccount} />
              )}
              {activeView === 'transactions' && <TransactionsView transactions={transactions} />}
              {activeView === 'customers' && <CustomersView customers={customers} />}
              {activeView === 'loans' && <LoansView loans={loans} />}
              {activeView === 'database' && <DatabaseView />}
              {activeView === 'sql' && <SqlPlaygroundView />}
            </>
          )}
        </main>
      </div>

      <AccountDialog
        account={selectedAccount}
        transactions={transactions}
        onClose={() => setSelectedAccount(null)}
      />
    </div>
  );
}
