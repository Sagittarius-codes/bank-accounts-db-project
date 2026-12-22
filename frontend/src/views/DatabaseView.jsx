import { useEffect, useMemo, useState } from 'react';
import { Database, Eye, KeyRound, Search, Table2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SearchInput } from '@/components/SearchInput';
import { EmptyState } from '@/components/EmptyState';
import { TablePagination } from '@/components/TablePagination';
import { fetchSchemaObject, fetchSchemaObjects } from '@/api';
import { useApi } from '@/hooks/useApi';
import { cn } from '@/lib/utils';

function formatCell(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function DatabaseView() {
  const { data: objects, loading, error } = useApi(fetchSchemaObjects);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (objects || []).filter((o) => !needle || o.name.toLowerCase().includes(needle));
  }, [objects, q]);

  useEffect(() => {
    if (!selected && objects?.length) setSelected(objects[0]);
  }, [objects, selected]);

  useEffect(() => {
    if (!selected) return undefined;
    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    fetchSchemaObject(selected.name, page, 15)
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch((err) => {
        if (!cancelled) {
          setDetail(null);
          setDetailError(err?.response?.data?.message || err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selected, page]);

  if (loading && !objects) {
    return (
      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (error) {
    return <p className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error.message}</p>;
  }

  return (
    <div className="grid animate-fade-in gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Card className="h-fit">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Database className="h-4 w-4 text-accent-foreground" />
              Schema objects
            </span>
            <Badge variant="secondary">{objects.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <SearchInput value={q} onChange={setQ} placeholder="Filter tables and views…" className="sm:max-w-none" />
          <div className="max-h-[540px] space-y-0.5 overflow-y-auto pr-1">
            {filtered.map((o) => (
              <button
                key={o.name}
                type="button"
                onClick={() => {
                  setSelected(o);
                  setPage(1);
                  setDetail(null);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted',
                  selected?.name === o.name && 'bg-accent text-accent-foreground'
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {o.kind === 'VIEW' ? (
                    <Eye className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <Table2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <span className="truncate font-medium">{o.name}</span>
                </span>
                <span className="num shrink-0 rounded-full bg-background/70 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  {o.rows}
                </span>
              </button>
            ))}
            {filtered.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No objects match.</p> : null}
          </div>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <CardTitle className="flex items-center gap-2">
            {selected?.name || 'Select an object'}
            {selected ? <Badge variant={selected.kind === 'VIEW' ? 'info' : 'teal'}>{selected.kind}</Badge> : null}
          </CardTitle>
          {detail ? <span className="text-xs text-muted-foreground">{detail.total} row(s)</span> : null}
        </CardHeader>

        <CardContent className="p-0">
          {detailLoading && !detail ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-8" />
              <Skeleton className="h-48" />
            </div>
          ) : detailError ? (
            <p className="m-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{detailError}</p>
          ) : detail ? (
            <>
              <div className="flex flex-wrap gap-1.5 border-b p-3">
                {detail.columns.map((c) => (
                  <span
                    key={c.name}
                    className="inline-flex items-center gap-1 rounded-md border bg-muted/40 px-2 py-1 font-mono text-[11px]"
                    title={`${c.type}${c.nullable ? ' (nullable)' : ' (NOT NULL)'}${c.primaryKey ? ' · primary key' : ''}`}
                  >
                    {c.primaryKey ? <KeyRound className="h-3 w-3 text-amber-600" /> : null}
                    <span className="font-semibold">{c.name}</span>
                    <span className="text-muted-foreground">{c.type}</span>
                    {!c.nullable ? <span className="text-rose-500">*</span> : null}
                  </span>
                ))}
              </div>

              {detail.rows.length === 0 ? (
                <EmptyState title="This object has no rows" icon={Table2} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10 text-right">#</TableHead>
                      {detail.columns.map((c) => (
                        <TableHead key={c.name} className={c.type === 'NUMBER' ? 'text-right' : ''}>
                          {c.name}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.rows.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="num text-right text-xs text-muted-foreground">
                          {(detail.page - 1) * detail.limit + i + 1}
                        </TableCell>
                        {detail.columns.map((c) => {
                          const value = row[c.name.toLowerCase()];
                          return (
                            <TableCell
                              key={c.name}
                              className={cn(
                                'max-w-[280px] truncate',
                                c.type === 'NUMBER' && 'num text-right',
                                (value === null || value === undefined) && 'italic text-muted-foreground'
                              )}
                              title={formatCell(value)}
                            >
                              {formatCell(value)}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              <TablePagination
                page={detail.page}
                pageCount={detail.pageCount}
                total={detail.total}
                perPage={detail.limit}
                onPageChange={setPage}
              />
            </>
          ) : (
            <EmptyState title="Choose a table or view" description="The schema list on the left shows every object." icon={Search} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
