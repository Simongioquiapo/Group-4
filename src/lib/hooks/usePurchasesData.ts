import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product, Supplier, Purchase, PurchaseItem } from '@/types/database';

export interface PurchaseWithItems extends Purchase {
  purchase_items: PurchaseItem[];
  suppliers: { name: string } | null;
}

export function usePurchasesData() {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<PurchaseWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Optional: exclude expired items from new purchases
      const today = new Date().toISOString().split('T')[0];
      const { data: prodData, error: prodErr } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .or(`expiration_date.is.null,expiration_date.gte.${today}`)
        .order('name');

      // 2. Fetch Suppliers
      const { data: supData, error: supErr } = await supabase
        .from('suppliers')
        .select('*')
        .order('name');
      if (supErr) throw supErr;

      // 3. Fetch Past Purchases (last 20)
      const { data: purchData, error: purchErr } = await supabase
        .from('purchases')
        .select(`
          *,
          purchase_items ( * ),
          suppliers ( name )
        `)
        .order('created_at', { ascending: false })
        .limit(20);
      if (purchErr) throw purchErr;

      setProducts(prodData as Product[]);
      setSuppliers(supData as Supplier[]);
      setPurchases(purchData as unknown as PurchaseWithItems[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchase data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { products, suppliers, purchases, loading, error, refresh: fetchData };
}