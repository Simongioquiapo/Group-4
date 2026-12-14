import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types/database';

export interface ExpiryProduct extends Product {
  days_left: number;
  status: 'expired' | 'near-expiry' | 'ok';
}

export function useExpirationData() {
  const [products, setProducts] = useState<ExpiryProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true) // Only check expiration for active items
        .not('expiration_date', 'is', null)
        .order('expiration_date', { ascending: true }); // Show soonest first
      
      if (err) throw err;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const processed = (data as Product[]).map(p => {
        const exp = new Date(p.expiration_date!);
        exp.setHours(0, 0, 0, 0);
        const daysLeft = Math.round((exp.getTime() - today.getTime()) / 86_400_000);
        
        let status: ExpiryProduct['status'] = 'ok';
        if (daysLeft < 0) status = 'expired';
        else if (daysLeft <= 30) status = 'near-expiry'; // 30-day warning window

        return { ...p, days_left: daysLeft, status };
      });

      setProducts(processed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expiration data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { products, loading, error, refresh: fetchData };
}