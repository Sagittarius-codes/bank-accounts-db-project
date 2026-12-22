import { useState } from 'react';
import { Building2, MapPin, Search, UserRound, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AccountTypeBadge } from '@/components/Badges';
import { EmptyState } from '@/components/EmptyState';
import { fetchBranchAccounts } from '@/api';
import { fmtPKR } from '@/lib/utils';

export function BranchesView({ branches }) {
  const [selected, setSelected] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const inspect = async (branch) => {
    setSelected(branch);
    setAccounts([]);
    setError(null);
    setLoading(true);
    try {
      const data = await fetchBranchAccounts(branch.branchid);
      setAccounts(data.accounts || []);
    } catch (err) {
      const data = err?.response?.data;
      setError(data?.message || err.message || 'Could not load branch accounts.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {branches.map((b) => (
          <Card key={b.branchid} className="transition-shadow hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="kpi-icon h-9 w-9">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-sm leading-tight">{b.branchname}</CardTitle>
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  #{b.branchid}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {b.street}, {b.city}
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                Manager: {b.managername}
              </p>
              <div className="flex items-center justify-between border-t pt-2">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Wallet className="h-3.5 w-3.5" />
                  {b.accountcount} accounts
                </span>
                <span className="num text-sm font-semibold">{fmtPKR(b.totalbalance)}</span>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={() => inspect(b)}>
                <Search className="h-3.5 w-3.5" />
                Inspect branch accounts
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => (!open ? setSelected(null) : null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected?.branchname}</DialogTitle>
            <DialogDescription>
              {selected?.street}, {selected?.city} · Manager: {selected?.managername}
            </DialogDescription>
          </DialogHeader>

          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading branch accounts…</p>
          ) : error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>
          ) : accounts.length === 0 ? (
            <EmptyState title="No accounts at this branch" icon={Building2} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Rate / Overdraft</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((a) => (
                  <TableRow key={a.accountno}>
                    <TableCell className="font-semibold">#{a.accountno}</TableCell>
                    <TableCell>
                      <AccountTypeBadge type={a.accounttype} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {a.accounttype === 'Savings'
                        ? `${Number(a.interestrate || 0).toFixed(2)}% APR`
                        : fmtPKR(a.overdraftlimit)}
                    </TableCell>
                    <TableCell className="num text-right font-semibold">{fmtPKR(a.balance)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
