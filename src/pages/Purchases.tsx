import { useMemo, useState } from 'react';
import { Plus, Trash2, Eye, Search } from 'lucide-react';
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
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  
  // Line form state (to add a single item to the purchase)
  const [selectedProduct, setSelectedProduct] = useState('');
  const [lineQty, setLineQty] = useState('');
  const [lineCost, setLineCost] = useState('');
  
  const [submitting, setSubmitting] = useState(false);

  // View Details State
  const [viewing, setViewing] = useState<PurchaseWithItems | null>(null);

  // Derived
  const totalCost = lines.reduce((sum, l) => sum + (l.quantity * l.unitCost), 0);
  
  const availableProducts = products.filter(p => !lines.some(l => l.productId === p.id));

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
      // 1. Create Purchase Header
      const { data: purchData, error: purchErr } = await supabase
        .from('purchases')
        .insert({
          user_id: user?.id,
          supplier_id: supplierId,
          total_cost: totalCost,
          purchase_date: purchaseDate
        })
        .select()
        .single();

      if (purchErr || !purchData) throw purchErr || new Error('Failed to create purchase.');

      // 2. Insert Purchase Items
      const items = lines.map(l => {
        const prod = products.find(p => p.id === l.productId);
        return {
          purchase_id: purchData.id,
          product_id: l.productId,
          product_name: prod?.name || 'Unknown',
          quantity: l.quantity,
          unit_cost: l.unitCost,
          subtotal: l.quantity * l.unitCost
        };
      });
      
      const { error: itemsErr } = await supabase.from('purchase_items').insert(items);
      if (itemsErr) throw itemsErr;

      // 3. Update Stock & Record Movements
      for (const l of lines) {
        const prod = products.find(p => p.id === l.productId);
        if (!prod) continue;

        // Update Product Stock
        const newQty = prod.quantity + l.quantity;
        const updateData: any = { quantity: newQty };
        
        // Also update cost price if it changed (moving average is complex, 
        // so we'll just update it to the latest cost to keep it simple)
        if (l.unitCost !== prod.cost_price) {
          updateData.cost_price = l.unitCost;
        }

        await supabase.from('products').update(updateData).eq('id', l.productId);

        // Insert Movement
        await supabase.from('stock_movements').insert({
          product_id: l.productId,
          user_id: user?.id,
          type: 'in',
          quantity: l.quantity,
          reason: `Purchase #${purchData.id.slice(0, 8)}`,
          reference_id: purchData.id
        });
      }

      success('Purchase recorded successfully.');
      setModalOpen(false);
      setLines([]);
      setSupplierId('');
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to save purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  const supOptions = suppliers.map(s => ({ value: s.id, label: s.name }));
  const prodOptions = availableProducts.map(p => ({ value: p.id, label: `${p.name} (Stock: ${p.quantity})` }));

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

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : purchases.length === 0 ? (
          <EmptyState 
            title="No purchases yet" 
            description="Record your first supplier purchase to restock inventory."
            action={<Button onClick={() => setModalOpen(true)} variant="secondary" size="sm">New Purchase</Button>}
          />
        ) : (
          <Table>
            <THead>
              <TH>Date</TH>
              <TH>Supplier</TH>
              <TH align="right">Items</TH>
              <TH align="right">Total Cost</TH>
              <TH align="right">Actions</TH>
            </THead>
            <TBody>
              {purchases.map((p) => (
                <TR key={p.id}>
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
          {/* Header info */}
          <div className="grid grid-cols-2 gap-4">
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
          </div>

          {/* Add line form */}
          <div className="bg-bg border border-border p-4 rounded-lg flex items-end gap-3">
            <div className="flex-1">
              <Select label="Product" value={selectedProduct} onChange={(e) => {
                setSelectedProduct(e.target.value);
                const p = products.find(prod => prod.id === e.target.value);
                if (p) setLineCost(String(p.cost_price)); // Pre-fill cost
              }} options={prodOptions} placeholder="Select product" />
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

          {/* Lines table */}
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
                <span className="text-text-sub block">Supplier</span>
                <span className="font-medium">{viewing.suppliers?.name}</span>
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