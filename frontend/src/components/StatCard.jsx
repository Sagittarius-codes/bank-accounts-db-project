import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function StatCard({ title, value, hint, icon: Icon, tone = 'default', prefix }) {
  return (
    <Card className="card-lift overflow-hidden">
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
          <p className="num mt-1 flex items-baseline gap-1 text-2xl font-bold text-foreground">
            {prefix ? <span className="text-sm font-semibold text-muted-foreground">{prefix}</span> : null}
            <span className="truncate" title={String(value)}>{value}</span>
          </p>
          {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {Icon ? (
          <div
            className={cn(
              'kpi-icon shrink-0',
              tone === 'teal' && 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
              tone === 'amber' && 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
              tone === 'sky' && 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
