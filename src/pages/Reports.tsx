import { useState } from 'react';
import { Download, Calendar as CalendarIcon, TrendingUp, DollarSign, ShoppingBag } from 'lucide-react';
import { useReportsData } from '@/lib/hooks/useReportsData';
import { formatPeso, formatDateTime } from '@/lib/utils';
import { downloadCSV } from '@/lib/csv';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

// Helper to get today's date in YYYY-MM-DD
const todayStr = new Date().toISOString().split('T')[0];
const firstOfMonthStr = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

export default function Reports() {
  const [startDate, setStartDate] = useState(firstOfMonthStr);
  const [endDate, setEndDate] = useState(todayStr);
  
  const { sales, bestSellers, loading, error } = useReportsData(startDate, endDate);

  // Derived KPIs
  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalTransactions = sales.length;
  const avgOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  const handleExportSales = () => {
    const exportData = sales.map(s => ({
      'Receipt ID': s.id.slice(0, 8),
      'Date': formatDateTime(s.created_at),
      'Cashier': s.profiles?.full_name || 'Unknown',
      'Total Amount (PHP)': s.total_amount
    }));
    downloadCSV(exportData, `sales_report_${startDate}_to_${endDate}`);
  };

  const handleExportBestSellers = () => {
    const exportData = bestSellers.map((b, i) => ({
      'Rank': i + 1,
      'Product Name': b.product_name,
      'Quantity Sold': b.quantity_sold,
      'Total Revenue (PHP)': b.total_revenue
    }));
    downloadCSV(exportData, `best_sellers_${startDate}_to_${endDate}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text-main">Reports & Analytics</h2>
          <p className="text-sm text-text-sub">Analyze your store's performance.</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Input 
            type="date" 
            value={startDate} 
            onChange={(e) => setStartDate(e.target.value)} 
            leftIcon={<CalendarIcon className="w-4 h-4" />}
          />
          <span className="text-text-sub">to</span>
          <Input 
            type="date" 
            value={endDate} 
            onChange={(e) => setEndDate(e.target.value)} 
            leftIcon={<CalendarIcon className="w-4 h-4" />}
          />
        </div>
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-2 text-primary mb-2">
            <DollarSign className="w-4 h-4" />
            <span className="text-sm font-medium">Total Revenue</span>
          </div>
          <div className="text-2xl font-bold text-text-main">{formatPeso(totalRevenue)}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-2 text-sky-400 mb-2">
            <ShoppingBag className="w-4 h-4" />
            <span className="text-sm font-medium">Transactions</span>
          </div>
          <div className="text-2xl font-bold text-text-main">{totalTransactions}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-2 text-amber-400 mb-2">
            <TrendingUp className="w-4 h-4" />
            <span className="text-sm font-medium">Average Order Value</span>
          </div>
          <div className="text-2xl font-bold text-text-main">{formatPeso(avgOrderValue)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Sales List */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h3 className="font-semibold text-text-main">Sales Transactions</h3>
            <Button variant="secondary" size="sm" onClick={handleExportSales} leftIcon={<Download className="w-4 h-4" />}>
              Export CSV
            </Button>
          </div>
          {loading ? (
            <div className="p-10 flex justify-center"><Spinner /></div>
          ) : sales.length === 0 ? (
            <EmptyState title="No sales found" description="Try adjusting your date range." />
          ) : (
            <div className="max-h-[400px] overflow-y-auto">
              <Table>
                <THead>
                  <TH>Date</TH>
                  <TH>Cashier</TH>
                  <TH align="right">Amount</TH>
                </THead>
                <TBody>
                  {sales.map(s => (
                    <TR key={s.id}>
                      <TD className="text-xs text-text-sub">{formatDateTime(s.created_at)}</TD>
                      <TD>{s.profiles?.full_name || 'Unknown'}</TD>
                      <TD align="right" className="font-mono text-primary">{formatPeso(s.total_amount)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </div>

        {/* Best Sellers */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h3 className="font-semibold text-text-main">Top 5 Best Sellers</h3>
            <Button variant="secondary" size="sm" onClick={handleExportBestSellers} leftIcon={<Download className="w-4 h-4" />}>
              Export CSV
            </Button>
          </div>
          {loading ? (
            <div className="p-10 flex justify-center"><Spinner /></div>
          ) : bestSellers.length === 0 ? (
            <EmptyState title="No items sold" description="Nothing to report for this range." />
          ) : (
            <Table>
              <THead>
                <TH>Product</TH>
                <TH align="right">Qty Sold</TH>
                <TH align="right">Revenue</TH>
              </THead>
              <TBody>
                {bestSellers.map((b, i) => (
                  <TR key={b.product_name}>
                    <TD className="font-medium">
                      <span className="text-text-sub mr-2">#{i + 1}</span>
                      {b.product_name}
                    </TD>
                    <TD align="right">{b.quantity_sold}</TD>
                    <TD align="right" className="font-mono text-primary">{formatPeso(b.total_revenue)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}