import { useState } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { useCategoriesData } from '@/lib/hooks/useProducts';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import type { Category } from '@/types/database';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

export default function Categories() {
  const { categories, loading, error, refresh } = useCategoriesData();
  const { isAdmin } = useAuth();
  const { success, error: toastError } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setDesc('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDesc(cat.description ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toastError('Category name is required.');
    setSubmitting(true);

    try {
      if (editing) {
        const { error } = await supabase
          .from('categories')
          .update({ name: name.trim(), description: desc.trim() || null })
          .eq('id', editing.id);
        if (error) throw error;
        success('Category updated.');
      } else {
        const { error } = await supabase
          .from('categories')
          .insert({ name: name.trim(), description: desc.trim() || null });
        if (error) throw error;
        success('Category added.');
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
      const { error } = await supabase.from('categories').delete().eq('id', deleteId);
      if (error) throw error;
      success('Category deleted.');
      setDeleteId(null);
      refresh();
    } catch (err) {
      // Handle foreign key constraint if products still use this category
      toastError(
        err instanceof Error 
          ? err.message 
          : 'Failed to delete. Make sure no products use this category.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-text-main">Categories</h2>
          <p className="text-sm text-text-sub">Organize your products.</p>
        </div>
        {isAdmin && (
          <Button onClick={openAdd} leftIcon={<Plus className="w-4 h-4" />}>
            Add Category
          </Button>
        )}
      </div>

      {error && <div className="text-red-400 text-sm">{error}</div>}

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : categories.length === 0 ? (
          <EmptyState 
            title="No categories yet" 
            description="Create your first category to organize products."
            action={isAdmin ? <Button onClick={openAdd} variant="secondary" size="sm">Add Category</Button> : undefined}
          />
        ) : (
          <Table>
            <THead>
              <TH>Name</TH>
              <TH>Description</TH>
              {isAdmin && (
                <TH align="right">Actions</TH>
              )}
            </THead>
            <TBody>
              {categories.map((c) => (
                <TR key={c.id}>
                  <TD className="font-medium">{c.name}</TD>
                  <TD className="text-text-sub">{c.description || '—'}</TD>
                  <TD align="right">
                    {isAdmin && (
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteId(c.id)}>
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </Button>
                      </div>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={handleSave} loading={submitting}>Save</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Beverages" autoFocus />
          <Input label="Description (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Softdrinks, juices..." />
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete Category"
        message="Are you sure? Products assigned to this category will become uncategorized."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}