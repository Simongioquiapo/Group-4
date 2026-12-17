import {
  Package,
  ShoppingCart,
  Wallet,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { SalesChart } from '@/components/dashboard/SalesChart';
import { RecentTransactions } from '@/components/dashboard/RecentTransactions';
import { AlertsPanel } from '@/components/dashboard/AlertsPanel';
import { useDashboardData } from '@/lib/hooks/useDashboardData';
import { formatPeso } from '@/lib/utils';

export default function Dashboard() {
  const { data, loading, error, refresh } = useDashboardData();

  if (loading && data.kpis.totalProducts === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-text-main">Overview</h2>
          <p className="text-sm text-text-sub">Quick snapshot of your store today.</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={refresh}
          leftIcon={<RefreshCw className="w-4 h-4" />}
        >
          Refresh
        </Button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total products"
          value={String(data.kpis.totalProducts)}
          icon={Package}
        />
        <KpiCard
          label="Today's sales"
          value={formatPeso(data.kpis.todaySales)}
          icon={ShoppingCart}
          tone="primary"
        />
        <KpiCard
          label="Inventory value"
          value={formatPeso(data.kpis.inventoryValue)}
          icon={Wallet}
          hint="Based on cost price (excludes expired)"
        />
        <KpiCard
          label="Low-stock items"
          value={String(data.kpis.lowStockCount)}
          icon={AlertTriangle}
          tone={
            data.kpis.lowStockCount > 0 || data.kpis.outOfStockCount > 0
              ? 'warning'
              : 'default'
          }
          hint={
            data.kpis.expiredCount > 0
              ? `${data.kpis.expiredCount} expired · ${data.kpis.outOfStockCount} out of stock`
              : data.kpis.outOfStockCount > 0
              ? `${data.kpis.outOfStockCount} out of stock`
              : undefined
          }
        />
      </div>

      {/* Chart + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader
              title="Sales — last 7 days"
              subtitle="Daily total in Philippine pesos"
            />
            <CardBody>
              <SalesChart data={data.sales7d} />
            </CardBody>
          </Card>
        </div>
        <Card>
          <CardHeader title="Recent transactions" subtitle="Latest 5 sales" />
          <CardBody>
            <RecentTransactions sales={data.recentSales} />
          </CardBody>
        </Card>
      </div>

      {/* Alerts (merged: Stock Alerts + Expiry Alerts) */}
      <AlertsPanel
        lowStock={data.lowStock}
        nearExpiry={data.nearExpiry}
        expired={data.expired}
        outOfStock={data.outOfStock}
      />
    </div>
  );
}