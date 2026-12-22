import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SearchInput } from '@/components/SearchInput';
import { TablePagination } from '@/components/TablePagination';
import { RoleBadge, TransactionBadge } from '@/components/Badges';
import { EmptyState } from '@/components/EmptyState';
import { usePagination } from '@/hooks/usePagination';
import { fmtDate, fmtPKR } from '@/lib/utils';

const amountClass = (type) =>
  type === 'Deposit'
    ? 'text-emerald-600 dark:text-emerald-400'
    : type === 'Withdrawal'
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-amber-600 dark:text-amber-400';

const amountPrefix = (type) => (type === 'Deposit' ? '+' : type === 'Withdrawal' ? '−' : '');

export function TransactionsView({ transactions }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesType = type === 'All' || t.transtype === type;
      const haystack = `${t.transid} ${t.accountno} ${t.city} ${t.initiatorname} ${t.initiatorrole}`.toLowerCase();
      return matchesType && (!needle || haystack.includes(needle));
    });
  }, [transactions, q, type]);

  const pagination = usePagination(filtered, 9);

  return (
    <Card className="animate-fade-in">
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search transaction, account, initiator…" />
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-[160px]">
            <option value="All">All types</option>
            <option value="Deposit">Deposit</option>
            <option value="Withdrawal">Withdrawal</option>
            <option value="Transfer">Transfer</option>
          </Select>
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} transaction(s)</span>
      </CardHeader>
      <CardContent className="p-0">
        {pagination.pageItems.length === 0 ? (
          <EmptyState title="No transactions match" description="Try a different search or type." icon={ArrowLeftRight} />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Trans ID</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Initiator</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((t) => (
                  <TableRow key={t.transid}>
                    <TableCell className="font-medium">#{t.transid}</TableCell>
                    <TableCell>#{t.accountno}</TableCell>
                    <TableCell className="text-muted-foreground">{t.city}</TableCell>
                    <TableCell className="text-muted-foreground">{fmtDate(t.transdate)}</TableCell>
                    <TableCell>
                      <TransactionBadge type={t.transtype} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="max-w-[150px] truncate">{t.initiatorname}</span>
                        <RoleBadge role={t.initiatorrole} />
                      </div>
                    </TableCell>
                    <TableCell className={`num text-right font-semibold ${amountClass(t.transtype)}`}>
                      {amountPrefix(t.transtype)}
                      {fmtPKR(t.amount)}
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
