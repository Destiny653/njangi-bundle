import { format } from 'date-fns';

import { ColumnDef } from '@tanstack/react-table';
import { Fund } from '@/lib/schemas/index.schema';
import { MoreHorizontal, ArrowRight, Pencil, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

interface ColumnsProps {
  onGenerateSessions: (fund: Fund) => void;
  onEdit: (fund: Fund) => void;
  onDelete: (fund: Fund) => void;
}

export const getColumns = ({
  onGenerateSessions,
  onEdit,
  onDelete,
}: ColumnsProps): ColumnDef<Fund>[] => [
  // ... (keep existing columns until actions)
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => {
      return (
        <div className="font-medium text-gray-900">{row.getValue('name')}</div>
      );
    },
  },
  {
    accessorKey: 'description',
    header: 'Description',
    cell: ({ row }) => (
      <div className="text-muted-foreground max-w-[300px] truncate">
        {row.getValue('description') || '—'}
      </div>
    ),
  },
  {
    accessorKey: 'amount',
    header: 'Target Amount',
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue('amount'));
      // Handle potentially invalid numbers safely
      if (isNaN(amount)) return <div>—</div>;

      const formatted = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'XAF',
      }).format(amount);
      return <div className="font-medium">{formatted}</div>;
    },
  },
  {
    accessorKey: 'contributionPolicy',
    header: 'Policy',
    cell: ({ row }) => {
      const policy = row.getValue('contributionPolicy') as string;
      let badgeClass = 'bg-gray-100 text-gray-800';

      if (policy === 'fixed') badgeClass = 'bg-blue-100 text-blue-800';
      if (policy === 'open') badgeClass = 'bg-green-100 text-green-800';

      return (
        <Badge
          variant="outline"
          className={`${badgeClass} border-none capitalize`}
        >
          {policy || '—'}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'balance',
    header: 'Current Balance',
    cell: ({ row }) => {
      const balance = parseFloat(row.getValue('balance') || '0');
      const formatted = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'XAF',
      }).format(balance);
      return <div className="font-medium text-green-600">{formatted}</div>;
    },
  },
  {
    accessorKey: 'createdAt',
    header: 'Created At',
    cell: ({ row }) => {
      const dateValue = row.getValue('createdAt');
      const date = dateValue ? new Date(dateValue as string) : null;
      return (
        <div className="text-muted-foreground text-xs">
          {date ? format(date, 'MMM d, yyyy') : '—'}
        </div>
      );
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const fund = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigator.clipboard.writeText(fund.id)}
            >
              Copy ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onEdit(fund)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit Fund
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onGenerateSessions(fund)}>
              <ArrowRight className="mr-2 h-4 w-4" />
              Generate Sessions
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(fund)}
              className="text-red-600 focus:text-red-600"
            >
              <Trash className="mr-2 h-4 w-4" />
              Delete Fund
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
