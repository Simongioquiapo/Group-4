import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product, Sale, SaleItem } from '@/types/database';

export interface SaleWithItems extends Sale {
  sale_items: SaleItem[];
  profiles: { full_name: string } | null;
}

export function useSalesData() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch Products (only those in stock)
      const { data: prodData, error: prodErr } = await supabase
        .from('products')
        .select('*')
        .gt('quantity', 0) 
        .eq('is_active', true) // Hide archived items from POS
        .order('name');
      if (prodErr) throw prodErr;

      // 2. Fetch Past Sales (last 20)
      const { data: salesData, error: salesErr } = await supabase
        .from('sales')
        .select(`
          *,
          sale_items ( * )
        `)
        .order('created_at', { ascending: false })
        .limit(20);
      if (salesErr) throw salesErr;

      setProducts(prodData as Product[]);
      setSales(salesData as unknown as SaleWithItems[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sales data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { products, sales, loading, error, refresh: fetchData };
}