import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, History, Search } from 'lucide-react';
import { useInventoryData } from '@/lib/hooks/useInventory';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types/database';
import { formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';

type Tab = 'history' | 'in' | 'out';

export default function Inventory() {
  const { products, movements, loading, error, refresh } = useInventoryData();
  const { user, isAdmin } = useAuth();
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<Tab>('history');
  const [search, setSearch] = useState('');
  const [filterProduct, setFilterProduct] = useState('');
  const [filterType, setFilterType] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    product_id: '',
    quantity: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Separate list for Stock-Out (includes expired items)
  const [allActiveProducts, setAllActiveProducts] = useState<Product[]>([]);

  useEffect(() => {
    const fetchAllActive = async () => {
      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name');
      if (data) setAllActiveProducts(data as Product[]);
    };
    fetchAllActive();
  }, [movements]);

  // Options for Stock-In: non-expired active (from useInventoryData)
  const stockInOptions = products
    .filter(p => !p.name.includes('[ARCHIVED]'))
    .map(p => ({
      value: p.id,
      label: `${p.name} (Stock: ${p.quantity})`
    }));

  // Options for Stock-Out: all active (including expired, for disposal)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const isExpiredProduct = (expiration_date: string | null) => {
    if (!expiration_date) return false;
    const exp = new Date(expiration_date);
    exp.setHours(0, 0, 0, 0);
    return exp < todayStart;
  };

  const stockOutOptions = allActiveProducts
    .filter(p => !p.name.includes('[ARCHIVED]'))
    .sort((a, b) => {
      const aExp = isExpiredProduct(a.expiration_date);
      const bExp = isExpiredProduct(b.expiration_date);
      if (aExp && !bExp) return -1;
      if (!aExp && bExp) return 1;
      return 0;
    })
    .map(p => {
      const expired = isExpiredProduct(p.expiration_date);
      return {
        value: p.id,
        label: `${p.name}${expired ? ' [EXPIRED]' : ''} (Stock: ${p.quantity})`,
      };
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.product_id || !formData.quantity) {
      return toastError('Please select a product and enter a quantity.');
    }

    if (activeTab === 'in' && !isAdmin) {
      return toastError('Only administrators can record stock-in.');
    }

    const qty = Number(formData.quantity);
    if (qty <= 0) return toastError('Quantity must be greater than 0.');

    // Look up the product in the right list
    const productSource = activeTab === 'in' ? products : allActiveProducts;
    const product = productSource.find(p => p.id === formData.product_id);
    if (!product) {
      return toastError('Product not found. Please refresh the page.');
    }

    if (activeTab === 'out' && product.quantity < qty) {
      return toastError(`Cannot remove ${qty} items. Only ${product.quantity} in stock.`);
    }

    setSubmitting(true);
    const isIn = activeTab === 'in';
    const movementType = isIn ? 'in' : 'out';
    const adjustment = isIn ? qty : -qty;

    try {
      // 1. Insert movement record
      const { error: movErr } = await supabase.from('stock_movements').insert({
        product_id: formData.product_id,
        user_id: user?.id,
        type: movementType,
        quantity: adjustment,
        reason: formData.reason.trim() || (isIn ? 'Manual Stock-In' : 'Manual Stock-Out'),
      });
      if (movErr) throw movErr;

      // 2. Update the product quantity
      const newQuantity = product.quantity + adjustment;
      const { error: prodErr } = await supabase
        .from('products')
        .update({ quantity: newQuantity })
        .eq('id', product.id);

      if (prodErr) throw prodErr;

      success(`Stock-${isIn ? 'in' : 'out'} recorded successfully.`);
      setFormData({ product_id: '', quantity: '', reason: '' });
      setActiveTab('history');
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to record movement.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMovements = movements.filter(m => {
    const matchesSearch =
      (m.products?.name.toLowerCase().includes(search.toLowerCase()) ?? false) ||
      (m.reason?.toLowerCase().includes(search.toLowerCase()) ?? false);

    const matchesProduct = filterProduct ? m.product_id === filterProduct : true;
    const matchesType = filterType ? m.type === filterType : true;

    return matchesSearch && matchesProduct && matchesType;
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-text-main">Inventory Control</h2>
        <p className="text-sm text-text-sub">Record manual stock-in/out and view movement history.</p>
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'history' ? 'bg-border/60 text-text-main' : 'text-text-sub hover:text-text-main'
          }`}
        >
          <History className="w-4 h-4" /> Movement History
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab('in')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'in' ? 'bg-primary/20 text-primary' : 'text-text-sub hover:text-primary'
            }`}
          >
            <ArrowDownToLine className="w-4 h-4" /> Stock-In
          </button>
        )}

        <button
          onClick={() => setActiveTab('out')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'out' ? 'bg-red-500/20 text-red-400' : 'text-text-sub hover:text-red-400'
          }`}
        >
          <ArrowUpFromLine className="w-4 h-4" /> Stock-Out
        </button>
      </div>

      {/* Content Area */}
      <div className="bg-card border border-border rounded-xl overflow-hidden p-5">
        {loading ? (
          <div className="py-10 flex justify-center"><Spinner /></div>
        ) : activeTab === 'history' ? (
          // HISTORY TAB
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="Search history..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  leftIcon={<Search className="w-4 h-4" />}
                />
              </div>
              <div className="w-full sm:w-64 shrink-0">
                <Select
                  value={filterProduct}
                  onChange={(e) => setFilterProduct(e.target.value)}
                  options={[
                    { value: '', label: 'All Products' },
                    ...products.map(p => ({ value: p.id, label: p.name }))
                  ]}
                />
              </div>
              <div className="w-full sm:w-44 shrink-0">
                <Select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  options={[
                    { value: '', label: 'All Types' },
                    { value: 'in', label: 'Stock-In' },
                    { value: 'out', label: 'Stock-Out' },
                  ]}
                />
              </div>
            </div>

            {filteredMovements.length === 0 ? (
              <EmptyState title="No movements recorded" description="Stock-in and stock-out records will appear here." />
            ) : (
              <Table>
                <THead>
                  <TH>Date</TH>
                  <TH>Product</TH>
                  <TH>Type</TH>
                  <TH align="right">Qty</TH>
                  <TH>Reason</TH>
                </THead>
                <TBody>
                  {filteredMovements.map((m) => (
                    <TR key={m.id}>
                      <TD className="text-xs text-text-sub whitespace-nowrap">{formatDateTime(m.created_at)}</TD>
                      <TD>
                        <div className="font-medium">{m.products?.name?.replace(' [ARCHIVED]', '') || 'Unknown'}</div>
                        <div className="text-xs text-text-sub font-mono">{m.products?.sku}</div>
                      </TD>
                      <TD>
                        <Badge tone={m.type === 'in' ? 'success' : m.type === 'out' ? 'danger' : 'neutral'}>
                          {m.type.toUpperCase()}
                        </Badge>
                      </TD>
                      <TD align="right" className="font-mono font-medium">
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                      </TD>
                      <TD className="text-sm">{m.reason}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </div>
        ) : (
          // FORM TAB (IN / OUT)
          <div className="max-w-lg">
            <h3 className="text-base font-semibold mb-4">
              {activeTab === 'in' ? 'Record Stock-In' : 'Record Stock-Out (Damage, Theft, etc.)'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Select
                label="Select Product"
                value={formData.product_id}
                onChange={(e) => setFormData({...formData, product_id: e.target.value})}
                options={activeTab === 'in' ? stockInOptions : stockOutOptions}
                placeholder="Select product..."
                required
              />
              <Input
                label="Quantity"
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                placeholder="e.g. 50"
                required
              />
              <Input
                label="Reason / Notes"
                value={formData.reason}
                onChange={(e) => setFormData({...formData, reason: e.target.value})}
                placeholder={activeTab === 'in' ? "e.g. New delivery from supplier" : "e.g. Expired items thrown away"}
              />
              <Button
                type="submit"
                loading={submitting}
                variant={activeTab === 'out' ? 'danger' : 'primary'}
                className="w-full"
              >
                Record {activeTab === 'in' ? 'Stock-In' : 'Stock-Out'}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}