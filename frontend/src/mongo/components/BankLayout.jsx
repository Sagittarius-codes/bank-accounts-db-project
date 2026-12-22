import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  Building2,
  CreditCard,
  FolderPlus,
  Landmark,
  LayoutDashboard,
  LogOut,
  ScrollText,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { SourceSwitch } from '@/components/SourceSwitch';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const NAV = {
  customer: [
    { to: '/bank/customer', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/bank/customer/accounts', label: 'My Accounts', icon: CreditCard },
    { to: '/bank/customer/transfer', label: 'Transfer Money', icon: ArrowLeftRight },
    { to: '/bank/customer/loans', label: 'My Loans', icon: Landmark },
    { to: '/bank/customer/beneficiaries', label: 'Beneficiaries', icon: Users },
    { to: '/bank/customer/notifications', label: 'Notifications', icon: Bell },
    { to: '/bank/customer/profile', label: 'Profile', icon: UserRound },
  ],
  manager: [
    { to: '/bank/manager', label: 'Branch Overview', icon: LayoutDashboard, end: true },
    { to: '/bank/manager/accounts', label: 'Accounts', icon: CreditCard },
    { to: '/bank/manager/customers', label: 'Customers', icon: Users },
    { to: '/bank/manager/transactions', label: 'Transactions', icon: ArrowLeftRight },
    { to: '/bank/manager/loans', label: 'Loan Approvals', icon: Landmark },
    { to: '/bank/manager/staff', label: 'Staff', icon: UserCog },
  ],
  admin: [
    { to: '/bank/admin', label: 'Global Overview', icon: LayoutDashboard, end: true },
    { to: '/bank/admin/branches', label: 'Branches', icon: Building2 },
    { to: '/bank/admin/employees', label: 'Employees', icon: UserCog },
    { to: '/bank/admin/customers', label: 'Customers', icon: Users },
    { to: '/bank/admin/accounts', label: 'Accounts', icon: CreditCard },
    { to: '/bank/admin/loans', label: 'Loans', icon: Landmark },
    { to: '/bank/admin/users', label: 'Users & Roles', icon: ShieldCheck },
    { to: '/bank/admin/audit', label: 'Audit Logs', icon: ScrollText },
  ],
  teller: [
    { to: '/bank/teller', label: 'Counter Overview', icon: LayoutDashboard, end: true },
    { to: '/bank/teller/operations', label: 'Counter Operations', icon: ArrowLeftRight },
    { to: '/bank/teller/open-account', label: 'Open Account', icon: FolderPlus },
  ],
};

const ROLE_LABEL = {
  admin: 'Administrator',
  manager: 'Branch Manager',
  teller: 'Teller',
  customer: 'Customer',
};

export function BankLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV[user.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/bank/login');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">PakBank</p>
              <p className="text-[11px] text-muted-foreground">
                MongoDB · {ROLE_LABEL[user.role]}
              </p>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <SourceSwitch current="mongo" />
            <ThemeToggle />
            <div className="hidden items-center gap-2 rounded-full border px-3 py-1 sm:flex">
              <span className="text-xs font-semibold">{user.name}</span>
              <Badge variant="teal" className="capitalize">{user.role}</Badge>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>

        <nav className="scrollbar-thin flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn('nav-item w-auto shrink-0 whitespace-nowrap px-3 py-1.5', isActive && 'nav-item-active')
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1500px]">
        <aside className="sticky top-[65px] hidden h-[calc(100vh-65px)] w-64 shrink-0 flex-col border-r p-4 md:flex">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {ROLE_LABEL[user.role]} workspace
          </p>
          <nav className="space-y-1">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cn('nav-item', isActive && 'nav-item-active')}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto space-y-3">
            <div className="rounded-lg border bg-card p-3 text-xs">
              <p className="font-semibold">{user.name}</p>
              <p className="mt-0.5 truncate text-muted-foreground">{user.email}</p>
              {user.branchName ? (
                <p className="mt-1 text-muted-foreground">{user.branchName}</p>
              ) : null}
            </div>
            <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
              Data source: MongoDB · demo credentials in CREDENTIALS.md
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
