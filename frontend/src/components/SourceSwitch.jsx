import { useNavigate } from 'react-router-dom';
import { Database } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Switches between the two data sources of the same UI:
 *   Oracle FreeSQL  -> /        (analytics console)
 *   MongoDB         -> /bank    (role-based banking app)
 */
export function SourceSwitch({ current, className = '' }) {
  const navigate = useNavigate();

  const options = [
    { id: 'oracle', label: 'Oracle FreeSQL', target: '/' },
    { id: 'mongo', label: 'MongoDB', target: '/bank' },
  ];

  return (
    <div
      className={cn('inline-flex items-center gap-1 rounded-lg border bg-muted/60 p-1', className)}
      role="group"
      aria-label="Data source"
    >
      <Database className="ml-1.5 h-3.5 w-3.5 text-muted-foreground" />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => navigate(o.target)}
          aria-pressed={current === o.id}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
            current === o.id
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
