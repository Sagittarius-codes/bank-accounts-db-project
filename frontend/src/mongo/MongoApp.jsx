import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, homeForRole, useAuth } from './AuthContext';
import { BankLayout } from './components/BankLayout';
import { LoginPage } from './pages/LoginPage';
import {
  CustomerAccountDetail,
  CustomerAccounts,
  CustomerBeneficiaries,
  CustomerDashboard,
  CustomerLoans,
  CustomerNotifications,
  CustomerProfile,
  CustomerTransfer,
} from './pages/customer/CustomerPages';
import {
  ManagerAccounts,
  ManagerCustomers,
  ManagerDashboard,
  ManagerLoans,
  ManagerStaff,
  ManagerTransactions,
} from './pages/manager/ManagerPages';
import {
  AdminAccounts,
  AdminAuditLogs,
  AdminBranches,
  AdminCustomers,
  AdminDashboard,
  AdminEmployees,
  AdminLoans,
  AdminUsers,
} from './pages/admin/AdminPages';
import { TellerDashboard, TellerOpenAccount, TellerOperations } from './pages/teller/TellerPages';

function FullPageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">
      Loading your banking workspace…
    </div>
  );
}

function RequireRole({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/bank/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />;
  return children;
}

function RoleHome() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/bank/login" replace />;
  return <Navigate to={homeForRole(user.role)} replace />;
}

export function MongoApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="" element={<RoleHome />} />

        <Route
          path="customer"
          element={
            <RequireRole roles={['customer']}>
              <BankLayout />
            </RequireRole>
          }
        >
          <Route index element={<CustomerDashboard />} />
          <Route path="accounts" element={<CustomerAccounts />} />
          <Route path="accounts/:accountNo" element={<CustomerAccountDetail />} />
          <Route path="transfer" element={<CustomerTransfer />} />
          <Route path="loans" element={<CustomerLoans />} />
          <Route path="beneficiaries" element={<CustomerBeneficiaries />} />
          <Route path="notifications" element={<CustomerNotifications />} />
          <Route path="profile" element={<CustomerProfile />} />
        </Route>

        <Route
          path="manager"
          element={
            <RequireRole roles={['manager']}>
              <BankLayout />
            </RequireRole>
          }
        >
          <Route index element={<ManagerDashboard />} />
          <Route path="accounts" element={<ManagerAccounts />} />
          <Route path="customers" element={<ManagerCustomers />} />
          <Route path="transactions" element={<ManagerTransactions />} />
          <Route path="loans" element={<ManagerLoans />} />
          <Route path="staff" element={<ManagerStaff />} />
        </Route>

        <Route
          path="admin"
          element={
            <RequireRole roles={['admin']}>
              <BankLayout />
            </RequireRole>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="branches" element={<AdminBranches />} />
          <Route path="employees" element={<AdminEmployees />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="accounts" element={<AdminAccounts />} />
          <Route path="loans" element={<AdminLoans />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="audit" element={<AdminAuditLogs />} />
        </Route>

        <Route
          path="teller"
          element={
            <RequireRole roles={['teller']}>
              <BankLayout />
            </RequireRole>
          }
        >
          <Route index element={<TellerDashboard />} />
          <Route path="operations" element={<TellerOperations />} />
          <Route path="open-account" element={<TellerOpenAccount />} />
        </Route>

        <Route path="*" element={<Navigate to="/bank" replace />} />
      </Routes>
    </AuthProvider>
  );
}
