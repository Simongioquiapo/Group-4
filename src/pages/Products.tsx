import { useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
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
  const { success, error: toastError } = useToast();

  // Filter state
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Form state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '', sku: '', category_id: '', supplier_id: '',
    cost_price: '', selling_price: '', quantity: '', min_stock: '5', expiration_date: ''
  });

  // Delete state
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Derived filtered list
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                            p.sku.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = filterCategory ? p.category_id === filterCategory : true;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, filterCategory]);

  const openAdd = () => {
    setEditing(null);
    setFormData({
      name: '', sku: '', category_id: categories[0]?.id || '', 
      supplier_id: suppliers[0]?.id || '', cost_price: '', selling_price: '', 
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
    if (!formData.name.trim() || !formData.sku.trim()) return toastError('Name and SKU are required.');
    
    setSubmitting(true);
    const payload = {
      name: formData.name.trim(),
      sku: formData.sku.trim().toUpperCase(),
      category_id: formData.category_id || null,
      supplier_id: formData.supplier_id || null,
      cost_price: Number(formData.cost_price),
      selling_price: Number(formData.selling_price),
      quantity: Number(formData.quantity),
      min_stock: Number(formData.min_stock),
      expiration_date: formData.expiration_date || null,
    };

    try {
      if (editing) {
        const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
        if (error) throw error;
        success('Product updated.');
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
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

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('products').delete().eq('id', deleteId);
      if (error) throw error;
      success('Product deleted.');
      setDeleteId(null);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setDeleting(false);
    }
  };

  const catOptions = categories.map(c => ({ value: c.id, label: c.name }));
  const supOptions = suppliers.map(s => ({ value: s.id, label: s.name }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text-main">Products</h2>
          <p className="text-sm text-text-sub">Manage your store's inventory catalog.</p>
        </div>
        {isAdmin && (
          <Button onClick={openAdd} leftIcon={<Plus className="w-4 h-4" />}>
            Add Product
          </Button>
        )}
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input 
            placeholder="Search by name or SKU..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
        <div className="sm:w-64">
          <Select 
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            options={[{ value: '', label: 'All Categories' }, ...catOptions]}
          />
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState 
            title={search ? "No matching products" : "No products yet"}
            description={search ? "Try a different search term." : "Add your first product to start tracking inventory."}
            action={isAdmin && !search ? <Button onClick={openAdd} variant="secondary" size="sm">Add Product</Button> : undefined}
          />
        ) : (
          <Table>
            <THead>
              <TH>Product</TH>
              <TH>SKU</TH>
              <TH align="right">Cost</TH>
              <TH align="right">Price</TH>
              <TH align="right">Stock</TH>
              <TH>Expiry</TH>
              {isAdmin && <TH align="right">Actions</TH>}
            </THead>
            <TBody>
              {filteredProducts.map((p) => {
                const isLowStock = p.quantity <= p.min_stock;
                const catName = categories.find(c => c.id === p.category_id)?.name || '—';
                
                return (
                  <TR key={p.id}>
                    <TD>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-text-sub">{catName}</div>
                    </TD>
                    <TD className="text-text-sub font-mono text-xs">{p.sku}</TD>
                    <TD align="right">{formatPeso(p.cost_price)}</TD>
                    <TD align="right">{formatPeso(p.selling_price)}</TD>
                    <TD align="right">
                      <Badge tone={isLowStock ? 'warning' : 'neutral'}>
                        {p.quantity}
                      </Badge>
                    </TD>
                    <TD className="text-xs text-text-sub">{formatDate(p.expiration_date)}</TD>
                    {isAdmin && (
                      <TD align="right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteId(p.id)}>
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </Button>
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

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title={editing ? 'Edit Product' : 'Add Product'}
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
          
          <Select label="Category" value={formData.category_id} onChange={(e) => setFormData({...formData, category_id: e.target.value})} options={catOptions} placeholder="Select category" />
          <Select label="Supplier" value={formData.supplier_id} onChange={(e) => setFormData({...formData, supplier_id: e.target.value})} options={supOptions} placeholder="Select supplier" />

          <Input label="Cost Price (₱)" type="number" step="0.01" min="0" value={formData.cost_price} onChange={(e) => setFormData({...formData, cost_price: e.target.value})} required />
          <Input label="Selling Price (₱)" type="number" step="0.01" min="0" value={formData.selling_price} onChange={(e) => setFormData({...formData, selling_price: e.target.value})} required />

          <Input label="Initial Quantity" type="number" min="0" value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: e.target.value})} required />
          <Input label="Min Stock Alert" type="number" min="0" value={formData.min_stock} onChange={(e) => setFormData({...formData, min_stock: e.target.value})} required hint="Alert when stock falls below this" />
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete Product"
        message="Are you sure you want to delete this product? All associated stock history will be lost."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}