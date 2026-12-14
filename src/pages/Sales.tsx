import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ShoppingCart, Trash2, Printer, Receipt, Calendar as CalendarIcon } from 'lucide-react';
import { useSalesData, type SaleWithItems } from '@/lib/hooks/useSalesData';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import { formatPeso, formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';

interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  maxStock: number;
}

export default function Sales() {
  const { products, sales, loading: dataLoading, refresh } = useSalesData();
  const { user, profile } = useAuth();
  const { success, error: toastError } = useToast();

  // Tab state (URL-aware)
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'history' ? 'history' : 'pos';
  const [activeTab, setActiveTabState] = useState<'pos' | 'history'>(initialTab);

  const setActiveTab = (tab: 'pos' | 'history') => {
    setActiveTabState(tab);
    if (tab === 'history') setSearchParams({ tab: 'history' });
    else setSearchParams({});
  };

  // POS state
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [checkingOut, setCheckingOut] = useState(false);
  const [receipt, setReceipt] = useState<SaleWithItems | null>(null);

  // History filters
  const [historySearch, setHistorySearch] = useState('');
  const [filterCashier, setFilterCashier] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  const filteredProducts = useMemo(() => {
    return products.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
    );
  }, [products, search]);

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const changeDue = Number(amountPaid) - cartTotal;

  const addToCart = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    setCart(prev => {
      const existing = prev.find(item => item.productId === productId);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          toastError(`Only ${product.quantity} in stock.`);
          return prev;
        }
        return prev.map(item =>
          item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, {
        productId: product.id,
        name: product.name,
        price: product.selling_price,
        quantity: 1,
        maxStock: product.quantity
      }];
    });
  };

  const updateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) return removeFromCart(productId);
    const item = cart.find(i => i.productId === productId);
    if (item && qty > item.maxStock) return toastError(`Only ${item.maxStock} in stock.`);

    setCart(prev => prev.map(i => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.productId !== productId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return toastError('Cart is empty.');
    if (Number(amountPaid) < cartTotal) return toastError('Insufficient cash.');

    setCheckingOut(true);
    try {
      const { data: saleData, error: saleErr } = await supabase
        .from('sales')
        .insert({
          user_id: user?.id,
          total_amount: cartTotal,
          amount_paid: Number(amountPaid),
          change_due: changeDue,
        })
        .select()
        .single();

      if (saleErr || !saleData) throw saleErr || new Error('Failed to create sale.');

      const saleItems = cart.map(item => ({
        sale_id: saleData.id,
        product_id: item.productId,
        product_name: item.name,
        quantity: item.quantity,
        unit_price: item.price,
        subtotal: item.price * item.quantity
      }));

      const { error: itemsErr } = await supabase.from('sale_items').insert(saleItems);
      if (itemsErr) throw itemsErr;

      for (const item of cart) {
        const currentProd = products.find(p => p.id === item.productId);
        if (!currentProd) continue;

        const newQty = currentProd.quantity - item.quantity;
        await supabase.from('products').update({ quantity: newQty }).eq('id', item.productId);
        await supabase.from('stock_movements').insert({
          product_id: item.productId,
          user_id: user?.id,
          type: 'out',
          quantity: -item.quantity,
          reason: `Sale #${saleData.id.slice(0, 8)}`,
          reference_id: saleData.id
        });
      }

      const receiptObj: SaleWithItems = {
        ...saleData,
        sale_items: saleItems.map(si => ({ ...si, id: crypto.randomUUID(), created_at: new Date().toISOString() })),
        profiles: { full_name: profile?.full_name || 'Cashier' }
      };

      setReceipt(receiptObj);
      success('Sale completed successfully!');
      setCart([]);
      setAmountPaid('');
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setCheckingOut(false);
    }
  };

  // Filtered history sales
  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const shortId = s.id.slice(0, 8).toLowerCase();
      const matchesSearch =
        historySearch.trim() === '' ||
        shortId.includes(historySearch.toLowerCase()) ||
        s.id.toLowerCase().includes(historySearch.toLowerCase());

      const cashier = s.profiles?.full_name || 'Unknown';
      const matchesCashier = filterCashier ? cashier === filterCashier : true;

      const created = new Date(s.created_at);
      const matchesFrom = filterDateFrom ? created >= new Date(`${filterDateFrom}T00:00:00`) : true;
      const matchesTo = filterDateTo ? created <= new Date(`${filterDateTo}T23:59:59`) : true;

      return matchesSearch && matchesCashier && matchesFrom && matchesTo;
    });
  }, [sales, historySearch, filterCashier, filterDateFrom, filterDateTo]);

  // Unique cashiers for dropdown
  const cashierOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of sales) {
      if (s.profiles?.full_name) set.add(s.profiles.full_name);
    }
    return Array.from(set).sort();
  }, [sales]);

  if (dataLoading && activeTab === 'pos') {
    return <div className="p-10 flex justify-center"><Spinner /></div>;
  }

  return (
    <div className="space-y-4 flex flex-col h-[calc(100vh-8rem)]">

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-lg w-fit shrink-0">
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'pos' ? 'bg-border/60 text-text-main' : 'text-text-sub hover:text-text-main'
          }`}
        >
          <ShoppingCart className="w-4 h-4" /> POS Terminal
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'history' ? 'bg-border/60 text-text-main' : 'text-text-sub hover:text-text-main'
          }`}
        >
          <Receipt className="w-4 h-4" /> Transaction History
        </button>
      </div>

      {activeTab === 'pos' ? (
        <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">
          {/* LEFT: Product Catalog */}
          <div className="flex-1 flex flex-col min-h-0 bg-card border border-border rounded-xl overflow-hidden">
            <div className="p-4 border-b border-border bg-bg/50">
              <Input
                placeholder="Scan barcode or search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
                className="text-lg py-3"
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {filteredProducts.length === 0 ? (
                <EmptyState title="No products found" description="Try a different search or add stock." />
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                  {filteredProducts.map(p => (
                    <button
                      key={p.id}
                      onClick={() => addToCart(p.id)}
                      className="flex flex-col items-start p-3 bg-bg border border-border rounded-lg hover:border-primary hover:bg-primary/5 transition text-left"
                    >
                      <span className="font-semibold text-sm line-clamp-2 leading-tight mb-2 text-text-main">{p.name}</span>
                      <div className="mt-auto w-full flex items-center justify-between">
                        <span className="text-primary font-mono text-sm">{formatPeso(p.selling_price)}</span>
                        <span className="text-xs text-text-sub bg-border/50 px-1.5 py-0.5 rounded">{p.quantity} left</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Cart & Checkout */}
          <div className="w-full lg:w-96 flex flex-col bg-card border border-border rounded-xl overflow-hidden shrink-0">
            <div className="p-4 border-b border-border flex items-center justify-between bg-bg/50">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-text-main">Current Sale</h3>
              </div>
              <span className="bg-primary text-bg text-xs font-bold px-2 py-0.5 rounded-full">{cart.length} items</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {cart.length === 0 ? (
                <div className="h-full flex items-center justify-center text-text-sub text-sm">
                  Click products to add them to the cart.
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map(item => (
                    <div key={item.productId} className="flex flex-col gap-2 p-3 bg-bg border border-border rounded-lg">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-sm font-medium text-text-main leading-tight">{item.name}</span>
                        <button onClick={() => removeFromCart(item.productId)} className="text-text-sub hover:text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 border border-border rounded bg-card">
                          <button onClick={() => updateCartQty(item.productId, item.quantity - 1)} className="px-2 py-1 hover:text-primary">-</button>
                          <span className="text-sm w-6 text-center font-mono">{item.quantity}</span>
                          <button onClick={() => updateCartQty(item.productId, item.quantity + 1)} className="px-2 py-1 hover:text-primary">+</button>
                        </div>
                        <span className="font-mono text-sm">{formatPeso(item.price * item.quantity)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Checkout Area */}
            <div className="p-4 border-t border-border bg-bg/80">
              <div className="flex justify-between text-lg font-bold mb-4">
                <span className="text-text-main">Total</span>
                <span className="text-primary font-mono">{formatPeso(cartTotal)}</span>
              </div>

              <div className="space-y-3">
                <Input
                  label="Cash Received"
                  type="number"
                  min="0"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder="0.00"
                  className="text-lg font-mono text-right"
                />
                <div className="flex justify-between text-sm">
                  <span className="text-text-sub">Change Due</span>
                  <span className={changeDue < 0 ? 'text-red-400 font-mono' : 'text-text-main font-mono font-bold'}>
                    {formatPeso(Math.max(0, changeDue))}
                  </span>
                </div>

                <Button
                  onClick={handleCheckout}
                  disabled={cart.length === 0 || Number(amountPaid) < cartTotal}
                  loading={checkingOut}
                  className="w-full py-3 text-lg"
                >
                  Complete Sale
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // HISTORY TAB
        <div className="bg-card border border-border rounded-xl overflow-hidden flex-1 flex flex-col">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold text-text-main">Recent Transactions</h3>
            <p className="text-xs text-text-sub">View and reprint past receipts.</p>
          </div>

          {/* FILTER BAR */}
          <div className="p-4 border-b border-border flex flex-col lg:flex-row gap-3">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search by receipt ID..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="w-full lg:w-52 shrink-0">
              <Select
                value={filterCashier}
                onChange={(e) => setFilterCashier(e.target.value)}
                options={[
                  { value: '', label: 'All Cashiers' },
                  ...cashierOptions.map(c => ({ value: c, label: c }))
                ]}
              />
            </div>
            <div className="w-full lg:w-44 shrink-0">
              <Input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                leftIcon={<CalendarIcon className="w-4 h-4" />}
              />
            </div>
            <div className="w-full lg:w-44 shrink-0">
              <Input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                leftIcon={<CalendarIcon className="w-4 h-4" />}
              />
            </div>
          </div>

          {filteredSales.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                title={sales.length === 0 ? "No transactions yet" : "No matching transactions"}
                description={
                  sales.length === 0
                    ? "Sales you make will appear here."
                    : "Try adjusting your filters."
                }
              />
            </div>
          ) : (
            <div className="overflow-y-auto">
              <Table>
                <THead>
                  <TH>Date & Time</TH>
                  <TH>Cashier</TH>
                  <TH align="right">Items</TH>
                  <TH align="right">Total Amount</TH>
                  <TH align="center">Action</TH>
                </THead>
                <TBody>
                  {filteredSales.map(s => (
                    <TR key={s.id}>
                      <TD className="text-sm">{formatDateTime(s.created_at)}</TD>
                      <TD>{s.profiles?.full_name || 'Unknown'}</TD>
                      <TD align="right">{s.sale_items.length}</TD>
                      <TD align="right" className="font-mono text-primary">{formatPeso(s.total_amount)}</TD>
                      <TD align="center">
                        <Button variant="secondary" size="sm" onClick={() => setReceipt(s)}>
                          View Receipt
                        </Button>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </div>
      )}

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

// --- Sub-component: Receipt Modal ---
function ReceiptModal({ receipt, onClose }: { receipt: SaleWithItems | null, onClose: () => void }) {
  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      open={!!receipt}
      onClose={onClose}
      title="Receipt"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button onClick={handlePrint} leftIcon={<Printer className="w-4 h-4" />}>Print Receipt</Button>
        </>
      }
    >
      <div className="bg-white text-black p-6 rounded-md font-mono text-sm max-w-sm mx-auto shadow-inner border border-gray-300 print:m-0 print:border-none print:shadow-none">
        <div className="text-center mb-4">
          <h2 className="text-xl font-bold tracking-widest">SARISTOCK</h2>
          <p className="text-xs text-gray-600">123 Sari-Sari St, Manila</p>
          <p className="text-xs text-gray-600">Tel: 0917-123-4567</p>
          <div className="mt-2 text-xs text-gray-500">
            {formatDateTime(receipt.created_at)}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            Receipt #{receipt.id.slice(0, 8)}
          </div>
        </div>

        <div className="border-t border-b border-dashed border-gray-400 py-2 mb-2">
          {receipt.sale_items.map((item, i) => (
            <div key={i} className="flex justify-between mb-1">
              <div className="flex-1 pr-2">
                <div>{item.product_name}</div>
                <div className="text-xs text-gray-500">
                  {item.quantity} x {formatPeso(item.unit_price)}
                </div>
              </div>
              <div>{formatPeso(item.subtotal)}</div>
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <div className="flex justify-between font-bold text-base mt-2">
            <span>TOTAL</span>
            <span>{formatPeso(receipt.total_amount)}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Cash</span>
            <span>{formatPeso(receipt.amount_paid)}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Change</span>
            <span>{formatPeso(receipt.change_due)}</span>
          </div>
        </div>

        <div className="text-center mt-6 text-xs text-gray-500">
          <p>Salamat po! Come again.</p>
          <p>Cashier: {receipt.profiles?.full_name || 'Cashier'}</p>
        </div>
      </div>
    </Modal>
  );
}