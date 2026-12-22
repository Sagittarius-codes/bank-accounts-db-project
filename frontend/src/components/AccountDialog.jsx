import { useMemo } from 'react';
import { CreditCard, Landmark, MapPin, Users, Wallet } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AccountTypeBadge, OwnershipBadge, TransactionBadge } from '@/components/Badges';
import { EmptyState } from '@/components/EmptyState';
import { fmtDate, fmtPKR } from '@/lib/utils';

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="rounded-md border p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold">{value}</p>
    </div>
  );
}

export function AccountDialog({ account, transactions, onClose }) {
  const rows = useMemo(
    () => (account ? transactions.filter((t) => t.accountno === account.accountno) : []),
    [account, transactions]
  );

  const owners = useMemo(() => {
    if (!account?.owners) return [];
    return account.owners.split(',').map((part) => {
      const m = part.trim().match(/^(.*)\s+\((Primary|Joint)\)$/);
      return m ? { name: m[1], type: m[2] } : { name: part.trim(), type: 'Owner' };
    });
  }, [account]);

  return (
    <Dialog open={!!account} onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        {account ? (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-xl">Account #{account.accountno}</DialogTitle>
                <AccountTypeBadge type={account.accounttype} />
              </div>
              <DialogDescription>
                {account.branchname} · {account.city}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border bg-gradient-to-br from-primary to-[#15406b] p-5 text-primary-foreground">
              <p className="text-xs font-medium uppercase tracking-wide text-primary-foreground/70">Current balance</p>
              <p className="num mt-1 text-3xl font-bold">{fmtPKR(account.balance)}</p>
              <p className="mt-2 text-xs text-primary-foreground/70">
                {account.accounttype === 'Savings'
                  ? `Savings · ${Number(account.interestrate || 0).toFixed(2)}% interest p.a.`
                  : `Checking · ${fmtPKR(account.overdraftlimit)} overdraft limit`}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Detail icon={Landmark} label="Branch" value={account.branchname} />
              <Detail icon={MapPin} label="City" value={account.city} />
              <Detail
                icon={Wallet}
                label={account.accounttype === 'Savings' ? 'Interest rate' : 'Overdraft limit'}
                value={
                  account.accounttype === 'Savings'
                    ? `${Number(account.interestrate || 0).toFixed(2)}%`
                    : fmtPKR(account.overdraftlimit)
                }
              />
              <Detail icon={Users} label="Owners" value={`${owners.length} owner(s)`} />
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">Account holders</p>
              <div className="flex flex-wrap gap-2">
                {owners.map((o) => (
                  <span key={`${o.name}-${o.type}`} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
                    {o.name}
                    <OwnershipBadge type={o.type} />
                  </span>
                ))}
                {owners.length === 0 ? <span className="text-sm text-muted-foreground">No owners recorded.</span> : null}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold">Transactions on this account</p>
                <Badge variant="secondary">{rows.length}</Badge>
              </div>
              {rows.length === 0 ? (
                <EmptyState title="No transactions" description="This account has no activity yet." icon={CreditCard} />
              ) : (
                <div className="max-h-64 overflow-y-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((t) => (
                        <TableRow key={t.transid}>
                          <TableCell className="font-medium">#{t.transid}</TableCell>
                          <TableCell className="text-muted-foreground">{fmtDate(t.transdate)}</TableCell>
                          <TableCell>
                            <TransactionBadge type={t.transtype} />
                          </TableCell>
                          <TableCell className="num text-right font-semibold">{fmtPKR(t.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
