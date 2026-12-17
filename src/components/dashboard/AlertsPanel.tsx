import { Link } from 'react-router-dom';
import { CalendarClock, PackageX } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type {
  LowStockProduct,
  NearExpiryProduct,
  ExpiredProduct,
  OutOfStockProduct,
} from '@/lib/hooks/useDashboardData';

export function AlertsPanel({
  lowStock,
  outOfStock,
  nearExpiry,
  expired,
}: {
  lowStock: LowStockProduct[];
  outOfStock: OutOfStockProduct[];
  nearExpiry: NearExpiryProduct[];
  expired: ExpiredProduct[];
}) {
  const hasExpiryIssues = expired.length > 0 || nearExpiry.length > 0;
  const outOfStockCount = outOfStock.length;
  const lowStockCount = lowStock.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Stock Alerts */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <PackageX className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-text-main">Stock Alerts</h3>
          <div className="flex items-center gap-1.5 ml-1">
            {lowStockCount > 0 && (
              <Badge tone="warning">{lowStockCount} low</Badge>
            )}
            {outOfStockCount > 0 && (
              <Badge tone="danger">{outOfStockCount} out</Badge>
            )}
          </div>
        </div>

        {lowStockCount === 0 && outOfStockCount === 0 ? (
          <p className="text-sm text-text-sub">All products are well stocked.</p>
        ) : (
          <ul className="space-y-2">
            {/* Out-of-stock items first (red) */}
            {outOfStock.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-text-main truncate">{p.name}</span>
                <span className="text-red-400 whitespace-nowrap text-xs font-medium">
                  0 / min {p.min_stock}
                </span>
              </li>
            ))}
            {/* Low-stock items after (amber) */}
            {lowStock.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-text-main truncate">{p.name}</span>
                <span className="text-amber-400 whitespace-nowrap text-xs">
                  {p.quantity} / min {p.min_stock}
                </span>
              </li>
            ))}
            <li className="pt-1">
              <Link to="/inventory" className="text-xs text-primary hover:underline">
                Manage inventory →
              </Link>
            </li>
          </ul>
        )}
      </div>

      {/* Expiry Alerts (Expired + Near merged) */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <CalendarClock className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-text-main">Expiry Alerts</h3>
          <div className="flex items-center gap-1.5 ml-1">
            {expired.length > 0 && (
              <Badge tone="danger">{expired.length} expired</Badge>
            )}
            {nearExpiry.length > 0 && (
              <Badge tone="warning">{nearExpiry.length} near</Badge>
            )}
          </div>
        </div>

        {!hasExpiryIssues ? (
          <p className="text-sm text-text-sub">No expired or near-expiry products.</p>
        ) : (
          <ul className="space-y-2">
            {expired.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-text-main truncate">{p.name}</span>
                <span className="text-red-400 whitespace-nowrap text-xs font-medium">
                  expired {p.days_overdue}d ago
                </span>
              </li>
            ))}
            {nearExpiry.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-text-main truncate">{p.name}</span>
                <span className="text-amber-400 whitespace-nowrap text-xs">
                  {p.days_left === 0
                    ? 'expires today'
                    : `in ${p.days_left} day${p.days_left === 1 ? '' : 's'}`}
                </span>
              </li>
            ))}
            <li className="pt-1">
              <Link to="/expiration" className="text-xs text-primary hover:underline">
                View expiration report →
              </Link>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}