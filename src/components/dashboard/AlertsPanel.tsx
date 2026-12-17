import { Link } from 'react-router-dom';
import { CalendarClock, PackageX } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type {
  LowStockProduct,
  NearExpiryProduct,
} from '@/lib/hooks/useDashboardData';

export function AlertsPanel({
  lowStock,
  nearExpiry,
  outOfStockCount,
}: {
  lowStock: LowStockProduct[];
  nearExpiry: NearExpiryProduct[];
  outOfStockCount: number;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <PackageX className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-text-main">Stock Alerts</h3>
          <div className="flex items-center gap-1.5 ml-1">
            {lowStock.length > 0 && (
              <Badge tone="warning">{lowStock.length} low</Badge>
            )}
            {outOfStockCount > 0 && (
              <Badge tone="danger">{outOfStockCount} out</Badge>
            )}
          </div>
        </div>

        {lowStock.length === 0 && outOfStockCount === 0 ? (
          <p className="text-sm text-text-sub">All products are well stocked.</p>
        ) : (
          <ul className="space-y-2">
            {lowStock.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="text-text-main truncate">{p.name}</span>
                <span className="text-text-sub whitespace-nowrap tabular-nums">
                  {p.quantity} / min {p.min_stock}
                </span>
              </li>
            ))}
            {outOfStockCount > 0 && lowStock.length === 0 && (
              <li className="text-sm text-red-400">
                {outOfStockCount} product{outOfStockCount === 1 ? '' : 's'} completely out of stock.
              </li>
            )}
            <li className="pt-1">
              <Link
                to="/inventory"
                className="text-xs text-primary hover:underline"
              >
                Manage inventory →
              </Link>
            </li>
          </ul>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <CalendarClock className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-text-main">Near expiry</h3>
          {nearExpiry.length > 0 && (
            <Badge tone="warning">{nearExpiry.length}</Badge>
          )}
        </div>
        {nearExpiry.length === 0 ? (
          <p className="text-sm text-text-sub">No products expiring in the next 7 days.</p>
        ) : (
          <ul className="space-y-2">
            {nearExpiry.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="text-text-main truncate">{p.name}</span>
                <span className="text-text-sub whitespace-nowrap">
                  {p.days_left === 0
                    ? 'expires today'
                    : `in ${p.days_left} day${p.days_left === 1 ? '' : 's'}`}
                </span>
              </li>
            ))}
            <li className="pt-1">
              <Link
                to="/expiration"
                className="text-xs text-primary hover:underline"
              >
                View expiration report →
              </Link>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}