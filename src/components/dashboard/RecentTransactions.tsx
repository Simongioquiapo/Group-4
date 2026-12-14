import { Link } from 'react-router-dom';
import { formatDateTime, formatPeso } from '@/lib/utils';
import type { RecentSale } from '@/lib/hooks/useDashboardData';

export function RecentTransactions({ sales }: { sales: RecentSale[] }) {
  if (sales.length === 0) {
    return (
      <p className="text-sm text-text-sub py-6 text-center">
        No sales recorded yet.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {sales.map((s) => (
        <li key={s.id} className="flex items-center justify-between py-2.5 gap-3">
          <div className="min-w-0">
            <div className="text-sm text-text-main truncate">
              Sale #{s.id.slice(0, 8)}
            </div>
            <div className="text-xs text-text-sub">
              {formatDateTime(s.created_at)} · {s.item_count} item
              {s.item_count === 1 ? '' : 's'}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-semibold text-text-main tabular-nums">
              {formatPeso(s.total_amount)}
            </div>
            <Link
              to="/sales?tab=history"
              className="text-xs text-primary hover:underline"
            >
              View sales
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}