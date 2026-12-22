import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAccounts,
  fetchBranchAccounts,
  fetchBranches,
  fetchCustomers,
  fetchLoans,
  fetchTransactions,
} from './api';

const fmtPKR = (value) =>
  `PKR ${Number(value || 0).toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'branches', label: 'Branches' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'customers', label: 'Customers' },
  { id: 'loans', label: 'Loans' },
];

export default function App() {
  const [city, setCity] = useState('All');
  const [activeTab, setActiveTab] = useState('overview');

  const [branches, setBranches] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loans, setLoans] = useState([]);

  const [selectedBranch, setSelectedBranch] = useState(null);
  const [branchAccounts, setBranchAccounts] = useState([]);
  const [branchLoading, setBranchLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const formatApiError = (err) => {
    const data = err?.response?.data;
    if (data && (data.oraCode || data.message)) {
      return {
        title: data.oraCode ? `Database Error (${data.oraCode})` : data.error || 'API Error',
        detail: data.message,
      };
    }
    return {
      title: 'Connection Error',
      detail: err?.message || 'Unable to reach the backend API. Ensure the server is running on port 5000.',
    };
  };

  const loadData = useCallback(async (selectedCity) => {
    setLoading(true);
    setError(null);
    try {
      const [br, ac, tx, cu, ln] = await Promise.all([
        fetchBranches(),
        fetchAccounts(selectedCity),
        fetchTransactions(selectedCity),
        fetchCustomers(),
        fetchLoans(),
      ]);
      setBranches(br);
      setAccounts(ac);
      setTransactions(tx);
      setCustomers(cu);
      setLoans(ln);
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

  const filteredBranches = useMemo(() => {
    if (city === 'All') return branches;
    return branches.filter((b) => b.city === city);
  }, [branches, city]);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0),
    [accounts]
  );

  const totalLoans = useMemo(
    () => loans.reduce((sum, l) => sum + Number(l.amount || 0), 0),
    [loans]
  );

  const handleInspectBranch = async (branch) => {
    setSelectedBranch(branch);
    setBranchLoading(true);
    setError(null);
    try {
      const data = await fetchBranchAccounts(branch.branchid);
      setBranchAccounts(data.accounts || []);
    } catch (err) {
      setError(formatApiError(err));
      setBranchAccounts([]);
    } finally {
      setBranchLoading(false);
    }
  };

  const renderBranchesSection = () => (
    <section className="panel">
      <div className="panel-header">
        <h2>Branches {city !== 'All' ? `— ${city}` : ''}</h2>
        <span className="panel-meta">{filteredBranches.length} branch(es)</span>
      </div>
      {filteredBranches.length === 0 ? (
        <div className="empty">No branches found.</div>
      ) : (
        <div className="branch-grid">
          {filteredBranches.map((b) => {
            const isSelected = selectedBranch?.branchid === b.branchid;
            return (
              <div className={`branch-card ${isSelected ? 'selected' : ''}`} key={b.branchid}>
                <div className="branch-title">{b.branchname}</div>
                <div className="branch-sub">
                  {b.street}, {b.city}
                </div>
                <div className="branch-sub">Manager: {b.managername || 'Unassigned'}</div>
                <div className="branch-stats">
                  <span>{b.accountcount} account(s)</span>
                  <strong>{fmtPKR(b.totalbalance)}</strong>
                </div>
                <button className="btn btn-outline" onClick={() => handleInspectBranch(b)}>
                  {isSelected ? 'Viewing Branch Accounts' : 'Inspect Branch Accounts'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {selectedBranch && (
        <div style={{ borderTop: '1px solid var(--border)' }}>
          <div className="panel-header">
            <h2>Accounts at {selectedBranch.branchname}</h2>
            <button className="btn btn-outline" onClick={() => setSelectedBranch(null)}>
              Close
            </button>
          </div>
          {branchLoading ? (
            <div className="loading">Loading branch accounts…</div>
          ) : branchAccounts.length === 0 ? (
            <div className="empty">No accounts assigned to this branch.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Account No</th>
                    <th>Type</th>
                    <th className="num">Rate / Overdraft</th>
                    <th className="num">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {branchAccounts.map((a) => (
                    <tr key={a.accountno}>
                      <td>#{a.accountno}</td>
                      <td>
                        <span
                          className={`badge ${
                            a.accounttype === 'Savings' ? 'badge-savings' : 'badge-checking'
                          }`}
                        >
                          {a.accounttype}
                        </span>
                      </td>
                      <td className="num">
                        {a.accounttype === 'Savings'
                          ? `${Number(a.interestrate || 0).toFixed(2)}% APR`
                          : fmtPKR(a.overdraftlimit)}
                      </td>
                      <td className="num">{fmtPKR(a.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );

  const renderAccountsSection = () => (
    <section className="panel">
      <div className="panel-header">
        <h2>Accounts {city !== 'All' ? `— ${city}` : ''}</h2>
        <span className="panel-meta">{accounts.length} account(s)</span>
      </div>
      {accounts.length === 0 ? (
        <div className="empty">No accounts match the selected city filter.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Account No</th>
                <th>Branch</th>
                <th>City</th>
                <th>Type</th>
                <th>Owners</th>
                <th className="num">Balance</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.accountno}>
                  <td><strong>#{a.accountno}</strong></td>
                  <td>{a.branchname}</td>
                  <td>{a.city}</td>
                  <td>
                    <span
                      className={`badge ${
                        a.accounttype === 'Savings' ? 'badge-savings' : 'badge-checking'
                      }`}
                    >
                      {a.accounttype}
                    </span>
                  </td>
                  <td className="wrap-cell">{a.owners || '—'}</td>
                  <td className="num"><strong>{fmtPKR(a.balance)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  const renderTransactionsSection = () => (
    <section className="panel">
      <div className="panel-header">
        <h2>Transactions {city !== 'All' ? `— ${city}` : ''}</h2>
        <span className="panel-meta">{transactions.length} transaction(s)</span>
      </div>
      {transactions.length === 0 ? (
        <div className="empty">No transactions match the selected city filter.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Trans ID</th>
                <th>Account</th>
                <th>City</th>
                <th>Date</th>
                <th>Type</th>
                <th>Initiator</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.transid}>
                  <td>#{t.transid}</td>
                  <td>#{t.accountno}</td>
                  <td>{t.city}</td>
                  <td>{t.transdate}</td>
                  <td>
                    <span className={`badge badge-${String(t.transtype).toLowerCase()}`}>
                      {t.transtype}
                    </span>
                  </td>
                  <td>
                    {t.initiatorname} <span className="panel-meta">({t.initiatorrole})</span>
                  </td>
                  <td className="num"><strong>{fmtPKR(t.amount)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  const renderCustomersSection = () => (
    <section className="panel">
      <div className="panel-header">
        <h2>Customers</h2>
        <span className="panel-meta">{customers.length} customer(s)</span>
      </div>
      {customers.length === 0 ? (
        <div className="empty">No customers found.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Phones</th>
                <th className="num">Accounts</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.customerid}>
                  <td>#{c.customerid}</td>
                  <td>
                    <strong>{c.fullname}</strong>{' '}
                    {Number(c.isemployee) === 1 && (
                      <span className="badge badge-dual">Also Employee</span>
                    )}
                  </td>
                  <td>{c.email || '—'}</td>
                  <td className="wrap-cell">{c.phones || '—'}</td>
                  <td className="num">{c.accountcount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  const renderLoansSection = () => (
    <section className="panel">
      <div className="panel-header">
        <h2>Loans</h2>
        <span className="panel-meta">
          {loans.length} loan(s) • Total {fmtPKR(totalLoans)}
        </span>
      </div>
      {loans.length === 0 ? (
        <div className="empty">No loans found.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Loan No</th>
                <th>Borrower</th>
                <th>Branch</th>
                <th>City</th>
                <th className="num">Interest Rate</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((l) => (
                <tr key={l.loanno}>
                  <td><strong>#{l.loanno}</strong></td>
                  <td>{l.borrowername}</td>
                  <td>{l.branchname}</td>
                  <td>{l.city}</td>
                  <td className="num">{Number(l.interestrate).toFixed(2)}%</td>
                  <td className="num"><strong>{fmtPKR(l.amount)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <h1>Bank Accounts &amp; Transactions Dashboard</h1>
            <p>Oracle FreeSQL &bull; Node.js Thin Mode API &bull; React + Axios</p>
          </div>
          <div className="controls">
            <label className="control-group" htmlFor="city-filter">
              <span>City:</span>
              <select
                id="city-filter"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setSelectedBranch(null);
                }}
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Cities' : c}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn" onClick={() => loadData(city)} disabled={loading}>
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {error && (
          <div className="error-banner" role="alert">
            <strong>{error.title}</strong>
            <span>{error.detail}</span>
          </div>
        )}

        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Total Balance {city !== 'All' ? `(${city})` : ''}</div>
            <div className="kpi-value">{fmtPKR(totalBalance)}</div>
            <div className="kpi-sub">Active deposit holdings</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Accounts</div>
            <div className="kpi-value">{accounts.length}</div>
            <div className="kpi-sub">
              {accounts.filter((a) => a.accounttype === 'Savings').length} Savings &bull;{' '}
              {accounts.filter((a) => a.accounttype === 'Checking').length} Checking
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Branches</div>
            <div className="kpi-value">{filteredBranches.length}</div>
            <div className="kpi-sub">
              {city === 'All' ? 'Across Islamabad, Lahore, Karachi' : `Filtered to ${city}`}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Transactions</div>
            <div className="kpi-value">{transactions.length}</div>
            <div className="kpi-sub">Logged deposits, withdrawals, transfers</div>
          </div>
        </section>

        <nav className="tabs" aria-label="Dashboard sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {loading && accounts.length === 0 ? (
          <div className="panel">
            <div className="loading">Loading data from Oracle FreeSQL API…</div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                {renderBranchesSection()}
                {renderAccountsSection()}
                {renderTransactionsSection()}
              </>
            )}
            {activeTab === 'branches' && renderBranchesSection()}
            {activeTab === 'accounts' && renderAccountsSection()}
            {activeTab === 'transactions' && renderTransactionsSection()}
            {activeTab === 'customers' && renderCustomersSection()}
            {activeTab === 'loans' && renderLoansSection()}
          </>
        )}
      </main>

      <footer className="footer">
        COMSATS University Islamabad &bull; Database Systems Lab Mid Term Project &bull; Section BCS-3B
      </footer>
    </div>
  );
}
