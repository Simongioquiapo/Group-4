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
      // 1. Fetch Products (in stock, active, and NOT expired)
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const { data: prodData, error: prodErr } = await supabase
        .from('products')
        .select('*')
        .gt('quantity', 0)
        .eq('is_active', true)
        .or(`expiration_date.is.null,expiration_date.gte.${today}`)
        .order('name');
      if (prodErr) throw prodErr;

      // 2. Fetch Past Sales (last 20)
      const { data: salesData, error: salesErr } = await supabase
        .from('sales')
        .select(`
          *,
          sale_items ( * )
        `)
        .order('created_at', { ascending: false });
      if (salesErr) throw salesErr;

      // 3. Fetch Profiles to map cashier names
      const { data: profilesData, error: profilesErr } = await supabase
        .from('profiles')
        .select('id, full_name');
      if (profilesErr) throw profilesErr;

      // Create a map of user_id -> full_name
      const profileMap = new Map<string, string>();
      (profilesData ?? []).forEach((p) => {
        profileMap.set(p.id, p.full_name || 'Unknown');
      });

      // Attach profile names to sales
      const formattedSales: SaleWithItems[] = (salesData ?? []).map((s) => ({
        ...s,
        profiles: { full_name: profileMap.get(s.user_id) || 'Unknown' }
      }));

      setProducts(prodData as Product[]);
      setSales(formattedSales);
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