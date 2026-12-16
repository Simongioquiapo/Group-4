import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product, StockMovement } from '@/types/database';

export interface MovementWithProduct extends StockMovement {
  products: { name: string; sku: string } | null;
}

export function useInventoryData() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<MovementWithProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const today = new Date().toISOString().split('T')[0];

      // 1. Fetch ACTIVE, NON-EXPIRED products (for Stock-In)
      const { data: prodData, error: prodErr } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .or(`expiration_date.is.null,expiration_date.gte.${today}`)
        .order('name');
      if (prodErr) throw prodErr;

      // 2. Fetch Movements (show all, even for archived products)
      const { data: movData, error: movErr } = await supabase
        .from('stock_movements')
        .select(`
          *,
          products ( name, sku )
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (movErr) throw movErr;

      setProducts(prodData as Product[]);
      setMovements(movData as unknown as MovementWithProduct[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { products, movements, loading, error, refresh: fetchData };
}