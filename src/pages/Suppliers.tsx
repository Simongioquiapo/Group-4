import { useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { useSuppliersData } from '@/lib/hooks/useSuppliersData';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import type { Supplier } from '@/types/database';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

export default function Suppliers() {
  const { suppliers, loading, error, refresh } = useSuppliersData();
  const { isAdmin } = useAuth();
  const { success, error: toastError } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '', contact_person: '', phone: '', email: '', address: ''
  });

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Search filter
  const [search, setSearch] = useState('');

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(s =>
      s.name.toLowerCase().includes(q) ||
      (s.contact_person ?? '').toLowerCase().includes(q) ||
      (s.phone ?? '').toLowerCase().includes(q) ||
      (s.email ?? '').toLowerCase().includes(q) ||
      (s.address ?? '').toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const openAdd = () => {
    setEditing(null);
    setFormData({ name: '', contact_person: '', phone: '', email: '', address: '' });
    setModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditing(s);
    setFormData({
      name: s.name,
      contact_person: s.contact_person ?? '',
      phone: s.phone ?? '',
      email: s.email ?? '',
      address: s.address ?? ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return toastError('Supplier name is required.');
    setSubmitting(true);

    const payload = {
      name: formData.name.trim(),
      contact_person: formData.contact_person.trim() || null,
      phone: formData.phone.trim() || null,
      email: formData.email.trim() || null,
      address: formData.address.trim() || null,
    };

    try {
      if (editing) {
        const { error } = await supabase.from('suppliers').update(payload).eq('id', editing.id);
        if (error) throw error;
        success('Supplier updated.');
      } else {
        const { error } = await supabase.from('suppliers').insert(payload);
        if (error) throw error;
        success('Supplier added.');
      }
      setModalOpen(false);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('suppliers').delete().eq('id', deleteId);
      if (error) throw error;
      success('Supplier deleted.');
      setDeleteId(null);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to delete. Ensure no products are linked to this supplier.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-text-main">Suppliers</h2>
          <p className="text-sm text-text-sub">Manage vendors you buy stock from.</p>
        </div>
        {isAdmin && (
          <Button onClick={openAdd} leftIcon={<Plus className="w-4 h-4" />}>
            Add Supplier
          </Button>
        )}
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      {/* SEARCH BAR */}
      <div className="bg-card border border-border rounded-xl p-4">
        <Input
          placeholder="Search by name, contact, phone, email, or address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
        />
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : filteredSuppliers.length === 0 ? (
          <EmptyState
            title={suppliers.length === 0 ? "No suppliers yet" : "No matching suppliers"}
            description={
              suppliers.length === 0
                ? "Add your first supplier to start tracking purchases."
                : "Try a different search term."
            }
            action={
              isAdmin && suppliers.length === 0
                ? <Button onClick={openAdd} variant="secondary" size="sm">Add Supplier</Button>
                : undefined
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Supplier</TH>
              <TH>Contact Person</TH>
              <TH>Phone</TH>
              <TH>Email</TH>
              {isAdmin && <TH align="right">Actions</TH>}
            </THead>
            <TBody>
              {filteredSuppliers.map((s) => (
                <TR key={s.id}>
                  <TD>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-text-sub">{s.address || 'No address'}</div>
                  </TD>
                  <TD>{s.contact_person || '—'}</TD>
                  <TD>{s.phone || '—'}</TD>
                  <TD className="text-text-sub text-xs">{s.email || '—'}</TD>
                  {isAdmin && (
                    <TD align="right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteId(s.id)}>
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </Button>
                      </div>
                    </TD>
                  )}
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title={editing ? 'Edit Supplier' : 'Add Supplier'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={handleSave} loading={submitting}>Save</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input label="Supplier Name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. San Miguel Distributor" required autoFocus />
          </div>
          <Input label="Contact Person" value={formData.contact_person} onChange={(e) => setFormData({...formData, contact_person: e.target.value})} placeholder="e.g. Maria Santos" />
          <Input label="Phone" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} placeholder="e.g. 0917-123-4567" />
          <div className="sm:col-span-2">
            <Input label="Email" type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="e.g. orders@supplier.com" />
          </div>
          <div className="sm:col-span-2">
            <Input label="Address" value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} placeholder="City / Region" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Supplier"
        message="Are you sure? Products linked to this supplier will become unassigned."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}