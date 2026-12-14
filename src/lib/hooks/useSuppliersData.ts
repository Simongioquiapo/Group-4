import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Supplier } from '@/types/database';

export function useSuppliersData() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('suppliers')
      .select('*')
      .order('name');
      
    if (err) setError(err.message);
    else setSuppliers(data as Supplier[]);
    
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  return { suppliers, loading, error, refresh: fetchSuppliers };
}