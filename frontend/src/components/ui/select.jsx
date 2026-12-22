import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Styled native select (shadcn-style appearance without the Radix Select
 * dependency). Keeping the native element also preserves keyboard and
 * mobile behaviour for free.
 */
const Select = React.forwardRef(({ className, children, ...props }, ref) => (
  <div className="relative inline-flex items-center">
    <select
      ref={ref}
      className={cn(
        'h-9 w-full appearance-none rounded-md border border-input bg-background py-1 pl-3 pr-8 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted-foreground" />
  </div>
));
Select.displayName = 'Select';

export { Select };
