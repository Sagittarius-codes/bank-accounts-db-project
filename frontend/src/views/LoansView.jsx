import { useMemo } from 'react';
import { Landmark, Percent, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatCard } from '@/components/StatCard';
import { EmptyState } from '@/components/EmptyState';
import { fmtPKR } from '@/lib/utils';

export function LoansView({ loans }) {
  const total = useMemo(() => loans.reduce((s, l) => s + Number(l.amount || 0), 0), [loans]);
  const avgRate = useMemo(
    () => (loans.length ? loans.reduce((s, l) => s + Number(l.interestrate || 0), 0) / loans.length : 0),
    [loans]
  );
  const branches = useMemo(() => new Set(loans.map((l) => l.city)).size, [loans]);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Loan Book" value={total.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} prefix="PKR" hint={`${loans.length} loans`} icon={Wallet} tone="teal" />
        <StatCard title="Average Interest" value={`${avgRate.toFixed(2)}%`} hint="Across all loans" icon={Percent} tone="amber" />
        <StatCard title="Cities Covered" value={branches} hint="Branches issuing loans" icon={Landmark} tone="sky" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Loan portfolio</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loans.length === 0 ? (
            <EmptyState title="No loans" icon={Landmark} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loan No</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead className="text-right">Interest Rate</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loans.map((l) => (
                  <TableRow key={l.loanno}>
                    <TableCell className="font-semibold">#{l.loanno}</TableCell>
                    <TableCell>{l.borrowername}</TableCell>
                    <TableCell>{l.branchname}</TableCell>
                    <TableCell className="text-muted-foreground">{l.city}</TableCell>
                    <TableCell className="num text-right">{Number(l.interestrate).toFixed(2)}%</TableCell>
                    <TableCell className="num text-right font-semibold">{fmtPKR(l.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
