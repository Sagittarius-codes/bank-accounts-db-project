import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const TRANSACTION_MAP = {
  Deposit: { variant: 'success', Icon: ArrowDownLeft },
  Withdrawal: { variant: 'destructive', Icon: ArrowUpRight },
  Transfer: { variant: 'warning', Icon: ArrowLeftRight },
};

export function TransactionBadge({ type }) {
  const { variant, Icon } = TRANSACTION_MAP[type] || { variant: 'secondary', Icon: ArrowLeftRight };
  return (
    <Badge variant={variant} className="gap-1">
      <Icon className="h-3 w-3" />
      {type}
    </Badge>
  );
}

export function AccountTypeBadge({ type }) {
  const variant = type === 'Savings' ? 'teal' : type === 'Checking' ? 'info' : 'secondary';
  return <Badge variant={variant}>{type}</Badge>;
}

export function OwnershipBadge({ type }) {
  return <Badge variant={type === 'Primary' ? 'default' : 'outline'}>{type}</Badge>;
}

export function RoleBadge({ role }) {
  return <Badge variant={role === 'Employee' ? 'warning' : 'secondary'}>{role}</Badge>;
}
