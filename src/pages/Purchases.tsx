import { useMemo, useState } from 'react';
import { Plus, Trash2, Eye, Search, Calendar as CalendarIcon } from 'lucide-react';
import { usePurchasesData, type PurchaseWithItems } from '@/lib/hooks/usePurchasesData';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import { formatPeso, formatDateTime, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

interface PurchaseLine {
  productId: string;
  quantity: number;
  unitCost: number;
}

export default function Purchases() {
  const { products, suppliers, purchases, loading, error, refresh } = usePurchasesData();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  // Create Purchase State
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [referenceNo, setReferenceNo] = useState('');
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [lineQty, setLineQty] = useState('');
  const [lineCost, setLineCost] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // View Details State
  const [viewing, setViewing] = useState<PurchaseWithItems | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  const totalCost = lines.reduce((sum, l) => sum + (l.quantity * l.unitCost), 0);
  const availableProducts = products.filter(p => !lines.some(l => l.productId === p.id));

  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      const shortId = p.id.slice(0, 8).toLowerCase();
      const supplierName = p.suppliers?.name?.toLowerCase() ?? '';
      const refNo = (p.reference_no ?? '').toLowerCase();
      const matchesSearch =
        search.trim() === '' ||
        shortId.includes(search.toLowerCase()) ||
        supplierName.includes(search.toLowerCase()) ||
        refNo.includes(search.toLowerCase());

      const matchesSupplier = filterSupplier ? p.supplier_id === filterSupplier : true;

      const purchaseDateObj = new Date(p.purchase_date);
      const matchesFrom = filterDateFrom ? purchaseDateObj >= new Date(`${filterDateFrom}T00:00:00`) : true;
      const matchesTo = filterDateTo ? purchaseDateObj <= new Date(`${filterDateTo}T23:59:59`) : true;

      return matchesSearch && matchesSupplier && matchesFrom && matchesTo;
    });
  }, [purchases, search, filterSupplier, filterDateFrom, filterDateTo]);

  const addLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !lineQty || !lineCost) return toastError('Fill all fields.');

    const qty = Number(lineQty);
    const cost = Number(lineCost);
    if (qty <= 0 || cost <= 0) return toastError('Quantity and cost must be > 0.');

    setLines(prev => [...prev, { productId: selectedProduct, quantity: qty, unitCost: cost }]);
    setSelectedProduct('');
    setLineQty('');
    setLineCost('');
  };

  const removeLine = (productId: string) => {
    setLines(prev => prev.filter(l => l.productId !== productId));
  };

  const handleSavePurchase = async () => {
    if (!supplierId) return toastError('Select a supplier.');
    if (lines.length === 0) return toastError('Add at least one item.');

    setSubmitting(true);
    try {
      const { data: purchData, error: purchErr } = await supabase
        .from('purchases')
        .insert({
          user_id: user?.id,
          supplier_id: supplierId,
          total_cost: totalCost,
          purchase_date: purchaseDate,
          reference_no: referenceNo.trim() || null,
        })
        .select()
        .single();

      if (purchErr || !purchData) throw purchErr || new Error('Failed to create purchase.');

      const items = lines.map(l => {
        const prod = products.find(p => p.id === l.productId);
        return {
          purchase_id: purchData.id,
          product_id: l.productId,
          product_name: prod?.name || 'Unknown',
          quantity: l.quantity,
          unit_cost: l.unitCost,
          subtotal: l.quantity * l.unitCost,
        };
      });

      const { error: itemsErr } = await supabase.from('purchase_items').insert(items);
      if (itemsErr) throw itemsErr;

      for (const l of lines) {
        const prod = products.find(p => p.id === l.productId);
        if (!prod) continue;

        const newQty = prod.quantity + l.quantity;
        const updateData: Record<string, unknown> = { quantity: newQty };
        if (l.unitCost !== prod.cost_price) updateData.cost_price = l.unitCost;
        if (supplierId) updateData.supplier_id = supplierId;

        await supabase.from('products').update(updateData).eq('id', l.productId);

        await supabase.from('stock_movements').insert({
          product_id: l.productId,
          user_id: user?.id,
          type: 'in',
          quantity: l.quantity,
          reason: `Purchase #${purchData.id.slice(0, 8)}`,
          reference_id: purchData.id,
        });
      }

      success('Purchase recorded successfully.');
      setModalOpen(false);
      setLines([]);
      setSupplierId('');
      setReferenceNo('');
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to save purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  const supOptions = suppliers.map(s => ({ value: s.id, label: s.name }));
  const prodOptions = availableProducts.map(p => ({ value: p.id, label: `${p.name} (Stock: ${p.quantity})` }));
  const filterSupOptions = [
    { value: '', label: 'All Suppliers' },
    ...suppliers.map(s => ({ value: s.id, label: s.name })),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-text-main">Purchases</h2>
          <p className="text-sm text-text-sub">Restock inventory from suppliers.</p>
        </div>
        <Button onClick={() => setModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
          New Purchase
        </Button>
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      {/* FILTER BAR */}
      <div className="bg-card border border-border rounded-xl p-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1 min-w-[200px]">
            <Input
              placeholder="Search by Ref #, DR #, or supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="w-full lg:w-52 shrink-0">
            <Select
              value={filterSupplier}
              onChange={(e) => setFilterSupplier(e.target.value)}
              options={filterSupOptions}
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
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : filteredPurchases.length === 0 ? (
          <EmptyState
            title={purchases.length === 0 ? 'No purchases yet' : 'No matching purchases'}
            description={
              purchases.length === 0
                ? 'Record your first supplier purchase to restock inventory.'
                : 'Try adjusting your filters.'
            }
            action={
              purchases.length === 0
                ? <Button onClick={() => setModalOpen(true)} variant="secondary" size="sm">New Purchase</Button>
                : undefined
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Ref #</TH>
              <TH>Supplier DR #</TH>
              <TH>Date</TH>
              <TH>Supplier</TH>
              <TH align="right">Items</TH>
              <TH align="right">Total Cost</TH>
              <TH align="right">Actions</TH>
            </THead>
            <TBody>
              {filteredPurchases.map((p) => (
                <TR key={p.id}>
                  <TD className="font-mono text-xs text-text-sub">{p.id.slice(0, 8).toUpperCase()}</TD>
                  <TD className="text-sm font-mono">{p.reference_no || '—'}</TD>
                  <TD className="text-sm">{formatDate(p.purchase_date)}</TD>
                  <TD className="font-medium">{p.suppliers?.name || '—'}</TD>
                  <TD align="right">{p.purchase_items.length}</TD>
                  <TD align="right" className="font-mono text-primary">{formatPeso(p.total_cost)}</TD>
                  <TD align="right">
                    <Button variant="ghost" size="sm" onClick={() => setViewing(p)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>

      {/* CREATE PURCHASE MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title="Record New Purchase"
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={handleSavePurchase} loading={submitting} disabled={lines.length === 0}>
              Save Purchase ({formatPeso(totalCost)})
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              options={supOptions}
              placeholder="Select supplier"
              required
            />
            <Input
              label="Purchase Date"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              required
            />
            <Input
              label="Supplier DR / Receipt # (optional)"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. DR-2026-12345"
            />
          </div>

          <div className="bg-bg border border-border p-4 rounded-lg flex items-end gap-3">
            <div className="flex-1">
              <Select
                label="Product"
                value={selectedProduct}
                onChange={(e) => {
                  const prodId = e.target.value;
                  setSelectedProduct(prodId);
                  const p = products.find(prod => prod.id === prodId);
                  if (p) {
                    setLineCost(String(p.cost_price));
                    if (p.supplier_id) {
                      setSupplierId(p.supplier_id);
                    }
                  }
                }}
                options={prodOptions}
                placeholder="Select product"
              />
            </div>
            <div className="w-24">
              <Input label="Qty" type="number" min="1" value={lineQty} onChange={(e) => setLineQty(e.target.value)} />
            </div>
            <div className="w-32">
              <Input label="Unit Cost (₱)" type="number" step="0.01" min="0" value={lineCost} onChange={(e) => setLineCost(e.target.value)} />
            </div>
            <Button variant="secondary" onClick={addLine} className="mb-0.5" leftIcon={<Plus className="w-4 h-4" />}>
              Add
            </Button>
          </div>

          {lines.length > 0 && (
            <div className="border border-border rounded-lg overflow-hidden">
              <Table>
                <THead>
                  <TH>Product</TH>
                  <TH align="right">Qty</TH>
                  <TH align="right">Unit Cost</TH>
                  <TH align="right">Subtotal</TH>
                  <TH align="center">Action</TH>
                </THead>
                <TBody>
                  {lines.map((l) => {
                    const p = products.find(prod => prod.id === l.productId);
                    return (
                      <TR key={l.productId}>
                        <TD className="font-medium">{p?.name || 'Unknown'}</TD>
                        <TD align="right">{l.quantity}</TD>
                        <TD align="right">{formatPeso(l.unitCost)}</TD>
                        <TD align="right">{formatPeso(l.quantity * l.unitCost)}</TD>
                        <TD align="center">
                          <button onClick={() => removeLine(l.productId)} className="text-red-400 hover:text-red-300">
                            <Trash2 className="w-4 h-4 mx-auto" />
                          </button>
                        </TD>
                      </TR>
                    );
                  })}
                  <TR className="bg-bg/50">
                    <TD className="font-bold" colSpan={3}>Total</TD>
                    <TD align="right" className="font-bold text-primary font-mono">{formatPeso(totalCost)}</TD>
                    <TD></TD>
                  </TR>
                </TBody>
              </Table>
            </div>
          )}
        </div>
      </Modal>

      {/* VIEW PURCHASE MODAL */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Purchase Details"
        footer={<Button onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-text-sub block">System Ref #</span>
                <span className="font-medium font-mono">{viewing.id.slice(0, 8).toUpperCase()}</span>
              </div>
              <div>
                <span className="text-text-sub block">Supplier DR #</span>
                <span className="font-medium font-mono">{viewing.reference_no || '—'}</span>
              </div>
              <div>
                <span className="text-text-sub block">Supplier</span>
                <span className="font-medium">{viewing.suppliers?.name || '—'}</span>
              </div>
              <div>
                <span className="text-text-sub block">Date</span>
                <span className="font-medium">{formatDate(viewing.purchase_date)}</span>
              </div>
              <div>
                <span className="text-text-sub block">Recorded At</span>
                <span className="font-medium">{formatDateTime(viewing.created_at)}</span>
              </div>
              <div>
                <span className="text-text-sub block">Total Cost</span>
                <span className="font-medium text-primary">{formatPeso(viewing.total_cost)}</span>
              </div>
            </div>

            <div className="border border-border rounded-lg overflow-hidden mt-4">
              <Table>
                <THead>
                  <TH>Product</TH>
                  <TH align="right">Qty</TH>
                  <TH align="right">Unit Cost</TH>
                  <TH align="right">Subtotal</TH>
                </THead>
                <TBody>
                  {viewing.purchase_items.map((item) => (
                    <TR key={item.id}>
                      <TD className="font-medium">{item.product_name}</TD>
                      <TD align="right">{item.quantity}</TD>
                      <TD align="right">{formatPeso(item.unit_cost)}</TD>
                      <TD align="right">{formatPeso(item.subtotal)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}