import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Archive } from 'lucide-react'; // <-- Changed Trash2 to Archive
import { useExpirationData, type ExpiryProduct } from '../lib/hooks/useExpirationData';
import { formatDate, formatPeso } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

type Filter = 'all' | 'expired' | 'near-expiry';

export default function Expiration() {
  const { products, loading, error, refresh } = useExpirationData();
  const { success, error: toastError } = useToast();
  
  const [filter, setFilter] = useState<Filter>('all');
  
  // Action state
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [archiving, setArchiving] = useState(false);

  // Counts
  const expiredCount = products.filter(p => p.status === 'expired').length;
  const nearExpiryCount = products.filter(p => p.status === 'near-expiry').length;
  const healthyCount = products.filter(p => p.status === 'ok').length;

  const filteredProducts = useMemo(() => {
    if (filter === 'expired') return products.filter(p => p.status === 'expired');
    if (filter === 'near-expiry') return products.filter(p => p.status === 'near-expiry');
    return products;
  }, [products, filter]);

  const handleArchive = async () => {
    if (!archiveId) return;
    setArchiving(true);
    try {
      const product = products.find(p => p.id === archiveId);
      if (!product) return;

      if (product.quantity > 0) {
        const { data: authData } = await supabase.auth.getUser();
        const { error: movErr } = await supabase.from('stock_movements').insert({
          product_id: archiveId,
          user_id: authData.user?.id ?? null,
          type: 'out',
          quantity: -product.quantity,
          reason: 'Expired item archived / disposed',
        });
        if (movErr) throw movErr;
      }

      const { error: updateErr } = await supabase
        .from('products')
        .update({ is_active: false, quantity: 0 })
        .eq('id', archiveId);

      if (updateErr) throw updateErr;

      success('Expired product archived and disposed stock logged.');
      setArchiveId(null);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to archive product.');
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-text-main">Expiration Monitoring</h2>
        <p className="text-sm text-text-sub">Track expired and near-expiry products.</p>
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button 
          onClick={() => setFilter('expired')}
          className={`p-5 rounded-xl border text-left transition ${filter === 'expired' ? 'bg-red-500/10 border-red-500/50' : 'bg-card border-border hover:border-red-500/30'}`}
        >
          <div className="flex items-center gap-2 text-red-400 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-sm font-medium">Expired</span>
          </div>
          <div className="text-3xl font-bold text-text-main">{expiredCount}</div>
        </button>
        
        <button 
          onClick={() => setFilter('near-expiry')}
          className={`p-5 rounded-xl border text-left transition ${filter === 'near-expiry' ? 'bg-amber-500/10 border-amber-500/50' : 'bg-card border-border hover:border-amber-500/30'}`}
        >
          <div className="flex items-center gap-2 text-amber-400 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-medium">Near Expiry (30 Days)</span>
          </div>
          <div className="text-3xl font-bold text-text-main">{nearExpiryCount}</div>
        </button>

        <button 
          onClick={() => setFilter('all')}
          className={`p-5 rounded-xl border text-left transition ${filter === 'all' ? 'bg-primary/10 border-primary/50' : 'bg-card border-border hover:border-primary/30'}`}
        >
          <div className="flex items-center gap-2 text-primary mb-2">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-sm font-medium">Healthy</span>
          </div>
          <div className="text-3xl font-bold text-text-main">{healthyCount}</div>
        </button>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState 
            title={filter === 'all' ? "No products with expiration dates" : "Nothing to show here"} 
            description={filter === 'all' ? "Add expiration dates to your products to track them." : `No products match the "${filter}" filter.`}
          />
        ) : (
          <Table>
            <THead>
              <TH>Product</TH>
              <TH>SKU</TH>
              <TH>Expiry Date</TH>
              <TH>Status</TH>
              <TH align="right">Stock</TH>
              <TH align="right">Value</TH>
              <TH align="center">Actions</TH>
            </THead>
            <TBody>
              {filteredProducts.map((p) => (
                <TR key={p.id}>
                  <TD className="font-medium">{p.name}</TD>
                  <TD className="text-text-sub font-mono text-xs">{p.sku}</TD>
                  <TD>{formatDate(p.expiration_date)}</TD>
                  <TD>
                    {p.status === 'expired' ? (
                      <Badge tone="danger">
                        Expired ({Math.abs(p.days_left)}d ago)
                      </Badge>
                    ) : p.days_left === 0 ? (
                      <Badge tone="warning">Expires today</Badge>
                    ) : (
                      <Badge tone={p.status === 'near-expiry' ? 'warning' : 'success'}>
                        In {p.days_left} day{p.days_left === 1 ? '' : 's'}
                      </Badge>
                    )}
                  </TD>
                  <TD align="right">{p.quantity}</TD>
                  <TD align="right" className="font-mono">{formatPeso(p.selling_price * p.quantity)}</TD>
                  <TD align="center">
                    {p.status === 'expired' ? (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setArchiveId(p.id)} 
                        title="Archive Expired Product"
                        className="text-amber-400 hover:text-amber-300"
                      >
                        <Archive className="w-4 h-4" /> {/* <-- Icon changed to Archive */}
                      </Button>
                    ) : (
                      <span className="text-text-sub text-xs">—</span>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>

      <ConfirmDialog
        open={!!archiveId}
        title="Archive Expired Product"
        message="Are you sure you want to archive this product? It will be removed from the POS and inventory lists, but you can restore it later from the Products page."
        confirmLabel="Archive"
        danger={false} // <-- Changed to false so the button is green/primary
        loading={archiving}
        onConfirm={handleArchive}
        onCancel={() => setArchiveId(null)}
      />
    </div>
  );
}