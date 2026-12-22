import { useMemo, useState } from 'react';
import { CreditCard, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SearchInput } from '@/components/SearchInput';
import { TablePagination } from '@/components/TablePagination';
import { AccountTypeBadge } from '@/components/Badges';
import { EmptyState } from '@/components/EmptyState';
import { usePagination } from '@/hooks/usePagination';
import { fmtPKR } from '@/lib/utils';

export function AccountsView({ accounts, onOpenAccount }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return accounts.filter((a) => {
      const matchesType = type === 'All' || a.accounttype === type;
      const haystack = `${a.accountno} ${a.branchname} ${a.city} ${a.owners || ''} ${a.accounttype}`.toLowerCase();
      return matchesType && (!needle || haystack.includes(needle));
    });
  }, [accounts, q, type]);

  const pagination = usePagination(filtered, 8);

  return (
    <Card className="animate-fade-in">
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search account, branch, owner…" />
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-[150px]">
            <option value="All">All types</option>
            <option value="Savings">Savings</option>
            <option value="Checking">Checking</option>
          </Select>
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} account(s)</span>
      </CardHeader>
      <CardContent className="p-0">
        {pagination.pageItems.length === 0 ? (
          <EmptyState title="No accounts match" description="Try a different search or account type." icon={CreditCard} />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Owners</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="w-16" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((a) => (
                  <TableRow key={a.accountno}>
                    <TableCell className="font-semibold">#{a.accountno}</TableCell>
                    <TableCell>{a.branchname}</TableCell>
                    <TableCell className="text-muted-foreground">{a.city}</TableCell>
                    <TableCell>
                      <AccountTypeBadge type={a.accounttype} />
                    </TableCell>
                    <TableCell className="max-w-[230px] truncate" title={a.owners}>
                      {a.owners || '—'}
                    </TableCell>
                    <TableCell className="num text-right font-semibold">{fmtPKR(a.balance)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => onOpenAccount(a)} aria-label={`View account ${a.accountno}`}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              page={pagination.page}
              pageCount={pagination.pageCount}
              total={pagination.total}
              perPage={pagination.perPage}
              onPageChange={pagination.setPage}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
