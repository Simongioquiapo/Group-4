import { useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Search, RotateCcw, Archive } from 'lucide-react';
import { useProductsData } from '@/lib/hooks/useProducts';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types/database';
import { formatPeso, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';

export default function Products() {
  const { products, categories, suppliers, loading, error, refresh } = useProductsData();
  const { isAdmin } = useAuth();
  const { success, error: toastError, info } = useToast();

  // Filter state
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  // Form state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '', sku: '', category_id: '', supplier_id: '',
    cost_price: '', selling_price: '', quantity: '', min_stock: '5', expiration_date: ''
  });

  // Action state
  const [actionId, setActionId] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [actionType, setActionType] = useState<'archive' | 'delete'>('archive');

  // Derived filtered list
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (showArchived && p.is_active) return false;
      if (!showArchived && !p.is_active) return false;

      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        filterCategory === '' ? true :
        filterCategory === 'uncategorized' ? !p.category_id :
        p.category_id === filterCategory;

      const matchesSupplier =
        filterSupplier === '' ? true :
        filterSupplier === 'unassigned' ? !p.supplier_id :
        p.supplier_id === filterSupplier;

      return matchesSearch && matchesCategory && matchesSupplier;
    });
  }, [products, search, filterCategory, filterSupplier, showArchived]);

  const openAdd = () => {
    setEditing(null);
    setFormData({
      name: '', sku: '', category_id: '',
      supplier_id: '', cost_price: '', selling_price: '',
      quantity: '0', min_stock: '5', expiration_date: ''
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setFormData({
      name: p.name,
      sku: p.sku,
      category_id: p.category_id || '',
      supplier_id: p.supplier_id || '',
      cost_price: String(p.cost_price),
      selling_price: String(p.selling_price),
      quantity: String(p.quantity),
      min_stock: String(p.min_stock),
      expiration_date: p.expiration_date || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.sku.trim()) {
      return toastError('Name and SKU are required.');
    }
    if (
      formData.cost_price === '' ||
      formData.selling_price === '' ||
      formData.quantity === '' ||
      formData.min_stock === ''
    ) {
      return toastError('All numeric fields are required.');
    }

    const costPriceNum = Number(formData.cost_price);
    const sellingPriceNum = Number(formData.selling_price);
    const quantityNum = Number(formData.quantity);
    const minStockNum = Number(formData.min_stock);

    if (costPriceNum <= 0) return toastError('Cost Price must be greater than ₱0.');
    if (sellingPriceNum <= 0) return toastError('Selling Price must be greater than ₱0.');
    if (quantityNum < 0) return toastError('Quantity cannot be negative.');
    if (minStockNum < 1) return toastError('Min Stock Alert must be at least 1.');

    setSubmitting(true);
    const cleanName = formData.name.replace(' [ARCHIVED]', '').trim();

    const payload = {
      name: cleanName,
      sku: formData.sku.trim().toUpperCase(),
      category_id: formData.category_id || null,
      supplier_id: formData.supplier_id || null,
      cost_price: costPriceNum,
      selling_price: sellingPriceNum,
      quantity: quantityNum,
      min_stock: minStockNum,
      expiration_date: formData.expiration_date || null,
      is_active: true,
    };

    try {
      if (editing) {
        const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
        if (error) throw error;
        success(showArchived ? 'Product restored and updated.' : 'Product updated.');
      } else {
        const { data: newProd, error } = await supabase
          .from('products')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;

        // Log initial stock as a movement when quantity > 0
        if (quantityNum > 0 && newProd) {
          const { data: authData } = await supabase.auth.getUser();
          await supabase.from('stock_movements').insert({
            product_id: newProd.id,
            user_id: authData.user?.id ?? null,
            type: 'in',
            quantity: quantityNum,
            reason: 'Initial stock on product creation',
          });
        }

        success('Product added.');
      }
      setModalOpen(false);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestore = (product: Product) => {
    openEdit(product);
  };

  const handleArchive = async () => {
    if (!actionId) return;
    setProcessing(true);
    try {
      const product = products.find(p => p.id === actionId);
      if (!product) return;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const isExpired =
        product.expiration_date != null &&
        new Date(product.expiration_date) < today;

      // If archived from Products page:
      // - Non-expired product: keep quantity & do NOT log movement (just hide from catalog)
      // - Expired product: zero quantity & log disposal movement
      const updatePayload: Record<string, unknown> = { is_active: false };

      if (isExpired) {
        if (product.quantity > 0) {
          const { data: authData } = await supabase.auth.getUser();
          const { error: movErr } = await supabase.from('stock_movements').insert({
            product_id: actionId,
            user_id: authData.user?.id ?? null,
            type: 'out',
            quantity: -product.quantity,
            reason: 'Expired item archived / disposed',
          });
          if (movErr) throw movErr;
        }
        updatePayload.quantity = 0;
      }

      const { error } = await supabase
        .from('products')
        .update(updatePayload)
        .eq('id', actionId);

      if (error) throw error;

      success(isExpired ? 'Expired product archived and disposed.' : 'Product archived.');
      info('Archived item hidden from POS and inventory.');
      setActionId(null);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to archive.');
    } finally {
      setProcessing(false);
    }
  };

  const handleHardDelete = async () => {
    if (!actionId) return;
    setProcessing(true);
    try {
      const { error } = await supabase.from('products').delete().eq('id', actionId);
      if (error) {
        if (error.code === '23503') {
          throw new Error('Cannot permanently delete. This product has sales/purchase history.');
        }
        throw error;
      }
      success('Product permanently deleted.');
      setActionId(null);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setProcessing(false);
    }
  };

  const openConfirm = (id: string, type: 'archive' | 'delete') => {
    setActionId(id);
    setActionType(type);
  };

  const catOptions = [
    { value: '', label: 'Uncategorized' },
    ...categories.map(c => ({ value: c.id, label: c.name }))
  ];
  const supOptions = [
    { value: '', label: 'Unassigned' },
    ...suppliers.map(s => ({ value: s.id, label: s.name }))
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text-main">Products</h2>
          <p className="text-sm text-text-sub">Manage your store's inventory catalog.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-lg">
            <button
              onClick={() => setShowArchived(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                !showArchived ? 'bg-border/60 text-text-main' : 'text-text-sub hover:text-text-main'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setShowArchived(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                showArchived ? 'bg-border/60 text-text-main' : 'text-text-sub hover:text-text-main'
              }`}
            >
              <Archive className="w-3 h-3" /> Archived
            </button>
          </div>
          {isAdmin && !showArchived && (
            <Button onClick={openAdd} leftIcon={<Plus className="w-4 h-4" />}>
              Add Product
            </Button>
          )}
        </div>
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
        <div className="sm:w-56">
          <Select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              { value: 'uncategorized', label: 'Uncategorized' },
              ...categories.map(c => ({ value: c.id, label: c.name }))
            ]}
          />
        </div>
        <div className="sm:w-56">
          <Select
            value={filterSupplier}
            onChange={(e) => setFilterSupplier(e.target.value)}
            options={[
              { value: '', label: 'All Suppliers' },
              { value: 'unassigned', label: 'Unassigned' },
              ...suppliers.map(s => ({ value: s.id, label: s.name }))
            ]}
          />
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            title={search ? 'No matching products' : showArchived ? 'No archived products' : 'No products yet'}
            description={
              search ? 'Try a different search term.' :
              showArchived ? 'Archived products will appear here.' :
              'Add your first product to start tracking inventory.'
            }
            action={isAdmin && !search && !showArchived ? <Button onClick={openAdd} variant="secondary" size="sm">Add Product</Button> : undefined}
          />
        ) : (
          <Table>
            <THead>
              <TH>Product</TH>
              <TH>SKU</TH>
              <TH align="right">Price</TH>
              <TH align="right">Stock</TH>
              {!showArchived && <TH>Expiry</TH>}
              {isAdmin && <TH align="right">Actions</TH>}
            </THead>
            <TBody>
              {filteredProducts.map((p) => {
                const isOutOfStock = p.quantity === 0;
                const isLowStock = p.quantity > 0 && p.quantity <= p.min_stock;
                const catName = categories.find(c => c.id === p.category_id)?.name || '—';
                const supName = suppliers.find(s => s.id === p.supplier_id)?.name || 'Unassigned';
                
                const expiryState: 'expired' | 'near' | 'healthy' | 'none' = (() => {
                  if (!p.expiration_date) return 'none';
                  const exp = new Date(p.expiration_date);
                  exp.setHours(0, 0, 0, 0);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const daysLeft = Math.round((exp.getTime() - today.getTime()) / 86_400_000);
                  if (daysLeft < 0) return 'expired';
                  if (daysLeft <= 30) return 'near';
                  return 'healthy';
                })();

                const isExpired = expiryState === 'expired';
                const isNearExpiry = expiryState === 'near';

                return (
                  <TR key={p.id} className={showArchived ? 'opacity-70' : ''}>
                    <TD>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-text-sub">{catName}</div>
                      <div className="text-xs text-blue-400">{supName}</div>
                    </TD>
                    <TD className="text-text-sub font-mono text-xs">{p.sku}</TD>
                    <TD align="right">{formatPeso(p.selling_price)}</TD>
                    <TD align="right">
                      {isOutOfStock ? (
                        <Badge tone="danger">0 · NO STOCK</Badge>
                      ) : (
                        <Badge tone={isLowStock ? 'warning' : 'neutral'}>
                          {p.quantity}{isLowStock ? ' · LOW' : ''}
                        </Badge>
                      )}
                    </TD>
                    {!showArchived && (
                      <TD className="text-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={
                              isExpired
                                ? 'text-red-400 font-medium'
                                : isNearExpiry
                                ? 'text-amber-400 font-medium'
                                : 'text-text-sub'
                            }
                          >
                            {formatDate(p.expiration_date)}
                          </span>
                          {isExpired && <Badge tone="danger">EXPIRED</Badge>}
                          {isNearExpiry && <Badge tone="warning">NEAR EXPIRY</Badge>}
                        </span>
                      </TD>
                    )}
                    {isAdmin && (
                      <TD align="right">
                        <div className="flex items-center justify-end gap-2">
                          {showArchived ? (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleRestore(p)}
                                leftIcon={<RotateCcw className="w-3 h-3" />}
                              >
                                Restore
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => openConfirm(p.id, 'delete')}>
                                <Trash2 className="w-4 h-4 text-red-400" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => openConfirm(p.id, 'archive')} title="Archive Product">
                                <Archive className="w-4 h-4 text-amber-400" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TD>
                    )}
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title={editing ? (showArchived ? 'Restore Product' : 'Edit Product') : 'Add Product'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={handleSave} loading={submitting}>Save Product</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input label="Product Name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Coca-Cola 1.5L" required />
          </div>
          <Input label="SKU (Barcode/Code)" value={formData.sku} onChange={(e) => setFormData({...formData, sku: e.target.value})} placeholder="e.g. BEV-COKE-1500" required />
          <Input label="Expiration Date (optional)" type="date" value={formData.expiration_date} onChange={(e) => setFormData({...formData, expiration_date: e.target.value})} />
          <Select label="Category" value={formData.category_id} onChange={(e) => setFormData({...formData, category_id: e.target.value})} options={catOptions} />
          <Select label="Supplier" value={formData.supplier_id} onChange={(e) => setFormData({...formData, supplier_id: e.target.value})} options={supOptions} />
          <Input label="Cost Price (₱)" type="number" step="0.01" min="0" value={formData.cost_price} onChange={(e) => setFormData({...formData, cost_price: e.target.value})} required />
          <Input label="Selling Price (₱)" type="number" step="0.01" min="0" value={formData.selling_price} onChange={(e) => setFormData({...formData, selling_price: e.target.value})} required />
          <Input label="Initial Quantity" type="number" min="0" value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: e.target.value})} required disabled={!!editing} className={editing ? 'opacity-60 cursor-not-allowed' : ''} hint={editing ? 'Use Inventory (Stock-In / Stock-Out) or Purchases to adjust stock.' : undefined} />
          <Input label="Min Stock Alert" type="number" min="0" value={formData.min_stock} onChange={(e) => setFormData({...formData, min_stock: e.target.value})} required hint="Alert when stock falls below this" />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!actionId}
        title={actionType === 'delete' ? "Permanently Delete Product" : "Archive Product"}
        message={
          actionType === 'delete'
            ? "This will permanently remove the product from the database. This action CANNOT be undone. (Note: If it has sales history, the database will block this)."
            : "This will hide the product from the POS and inventory lists, but keep all its details intact. You can restore it later."
        }
        confirmLabel={actionType === 'delete' ? "Permanently Delete" : "Archive"}
        danger={actionType === 'delete'}
        loading={processing}
        onConfirm={actionType === 'delete' ? handleHardDelete : handleArchive}
        onCancel={() => setActionId(null)}
      />
    </div>
  );
}