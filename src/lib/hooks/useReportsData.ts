import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface ReportSale {
  id: string;
  created_at: string;
  total_amount: number;
  user_id: string;
  profiles: { full_name: string } | null; // We will manually attach this
}

export interface BestSeller {
  product_name: string;
  quantity_sold: number;
  total_revenue: number;
}

export function useReportsData(startDate: string, endDate: string) {
  const [sales, setSales] = useState<ReportSale[]>([]);
  const [bestSellers, setBestSellers] = useState<BestSeller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const startISO = new Date(`${startDate}T00:00:00`).toISOString();
      const endISO = new Date(`${endDate}T23:59:59`).toISOString();

      // 1. Fetch Sales in range (No joins!)
      const { data: salesData, error: salesErr } = await supabase
        .from('sales')
        .select('*')
        .gte('created_at', startISO)
        .lte('created_at', endISO)
        .order('created_at', { ascending: false });
      if (salesErr) throw salesErr;

      // 2. Fetch all Profiles
      const { data: profilesData, error: profilesErr } = await supabase
        .from('profiles')
        .select('id, full_name');
      if (profilesErr) throw profilesErr;

      // Create a map of user_id -> full_name for fast lookup
      const profileMap = new Map<string, string>();
      (profilesData ?? []).forEach((p) => {
        profileMap.set(p.id, p.full_name || 'Unknown');
      });

      // Attach profile names to sales
      const formattedSales: ReportSale[] = (salesData ?? []).map((s) => ({
        ...s,
        profiles: { full_name: profileMap.get(s.user_id) || 'Unknown' }
      }));

      // 3. Fetch Sale Items for Best Sellers in range
      const { data: itemsData, error: itemsErr } = await supabase
        .from('sale_items')
        .select('product_name, quantity, subtotal')
        .gte('created_at', startISO)
        .lte('created_at', endISO);
      if (itemsErr) throw itemsErr;

      // Calculate Best Sellers
      const sellerMap = new Map<string, BestSeller>();
      for (const item of itemsData ?? []) {
        const existing = sellerMap.get(item.product_name) || { 
          product_name: item.product_name, 
          quantity_sold: 0, 
          total_revenue: 0 
        };
        existing.quantity_sold += item.quantity;
        existing.total_revenue += Number(item.subtotal);
        sellerMap.set(item.product_name, existing);
      }
      const sortedSellers = Array.from(sellerMap.values())
        .sort((a, b) => b.quantity_sold - a.quantity_sold)
        .slice(0, 5); // Top 5

      setSales(formattedSales);
      setBestSellers(sortedSellers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { sales, bestSellers, loading, error, refresh: fetchData };
}