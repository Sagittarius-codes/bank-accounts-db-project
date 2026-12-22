import { useMemo, useState } from 'react';
import { Play, RotateCcw, TerminalSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/EmptyState';
import { runSql } from '@/api';
import { SAMPLE_CATEGORIES, SAMPLE_QUERIES } from '@/oracle/sampleQueries';
import { cn } from '@/lib/utils';

function renderCell(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function SqlPlaygroundView() {
  const [sql, setSql] = useState(SAMPLE_QUERIES[0].sql);
  const [category, setCategory] = useState('All');
  const [activeId, setActiveId] = useState(SAMPLE_QUERIES[0].id);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [running, setRunning] = useState(false);

  const samples = useMemo(
    () => (category === 'All' ? SAMPLE_QUERIES : SAMPLE_QUERIES.filter((q) => q.category === category)),
    [category]
  );

  const run = async () => {
    if (!sql.trim() || running) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      setResult(await runSql(sql));
    } catch (err) {
      const data = err?.response?.data;
      setError({
        title: data?.error || 'SQL execution failed',
        oraCode: data?.oraCode || null,
        message: data?.message || err.message,
      });
    } finally {
      setRunning(false);
    }
  };

  const loadSample = (sample) => {
    setSql(sample.sql);
    setActiveId(sample.id);
    setResult(null);
    setError(null);
  };

  return (
    <div className="grid animate-fade-in gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2">
              <TerminalSquare className="h-4 w-4 text-accent-foreground" />
              SQL editor
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">Ctrl + Enter to run</Badge>
              <Button variant="outline" size="sm" onClick={() => { setSql(''); setResult(null); setError(null); setActiveId(null); }}>
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </Button>
              <Button size="sm" onClick={run} disabled={running || !sql.trim()}>
                <Play className="h-3.5 w-3.5" />
                {running ? 'Running…' : 'Run'}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  run();
                }
              }}
              spellCheck={false}
              aria-label="SQL editor"
              className="min-h-[230px] w-full resize-y rounded-md border border-slate-800 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100 shadow-inner outline-none transition-shadow focus:ring-2 focus:ring-ring"
            />
            <p className="text-[11px] text-muted-foreground">
              Allowed: <code className="rounded bg-muted px-1">SELECT</code>,{' '}
              <code className="rounded bg-muted px-1">WITH</code>,{' '}
              <code className="rounded bg-muted px-1">CREATE VIEW</code>,{' '}
              <code className="rounded bg-muted px-1">DROP VIEW</code>. Results are capped at 500 rows.
            </p>
          </CardContent>
        </Card>

        {error ? (
          <Card className="border-destructive/40">
            <CardContent className="space-y-1 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
                {error.title}
                {error.oraCode ? <Badge variant="destructive">{error.oraCode}</Badge> : null}
              </p>
              <p className="font-mono text-xs text-muted-foreground">{error.message}</p>
            </CardContent>
          </Card>
        ) : null}

        {result?.kind === 'command' ? (
          <Card className="border-emerald-400/40">
            <CardContent className="p-4 text-sm text-emerald-700 dark:text-emerald-400">
              {result.message}
              {result.rowsAffected !== null ? ` (${result.rowsAffected} row(s) affected)` : ''}
            </CardContent>
          </Card>
        ) : null}

        {result?.kind === 'rows' ? (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle>Result</CardTitle>
              <span className="text-xs text-muted-foreground">
                {result.rowCount} row(s){result.truncated ? ' · showing the first 500' : ''}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              {result.rowCount === 0 ? (
                <EmptyState title="Query returned no rows" />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10 text-right">#</TableHead>
                      {result.columns.map((c) => (
                        <TableHead key={c}>{c}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.rows.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="num text-right text-xs text-muted-foreground">{i + 1}</TableCell>
                        {result.columns.map((c) => {
                          const value = row[c];
                          return (
                            <TableCell
                              key={c}
                              className={cn(
                                'max-w-[300px] truncate',
                                typeof value === 'number' && 'num text-right',
                                (value === null || value === undefined) && 'italic text-muted-foreground'
                              )}
                              title={renderCell(value)}
                            >
                              {renderCell(value)}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>

      <Card className="h-fit">
        <CardHeader className="pb-3">
          <CardTitle>Sample queries</CardTitle>
          <p className="text-xs text-muted-foreground">{SAMPLE_QUERIES.length} examples across {SAMPLE_CATEGORIES.length - 1} categories.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full">
            {SAMPLE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>
            ))}
          </Select>

          <div className="max-h-[560px] space-y-1 overflow-y-auto pr-1">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => loadSample(s)}
                className={cn(
                  'w-full rounded-md border border-transparent px-2.5 py-2 text-left transition-colors hover:bg-muted',
                  activeId === s.id && 'border-border bg-accent text-accent-foreground'
                )}
              >
                <span className="block text-sm font-medium">{s.title}</span>
                <span className="block text-[11px] text-muted-foreground">{s.category}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
