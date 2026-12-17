import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types/database';

export interface DashboardKpis {
  totalProducts: number;
  todaySales: number;
  inventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  nearExpiryCount: number;
  expiredCount: number;
}

export interface SalesPoint {
  date: string;
  label: string;
  total: number;
}

export interface RecentSale {
  id: string;
  created_at: string;
  total_amount: number;
  item_count: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  quantity: number;
  min_stock: number;
}

export interface OutOfStockProduct {
  id: string;
  name: string;
  min_stock: number;
}

export interface NearExpiryProduct {
  id: string;
  name: string;
  expiration_date: string;
  days_left: number;
}

export interface ExpiredProduct {
  id: string;
  name: string;
  expiration_date: string;
  days_overdue: number;
}

interface DashboardData {
  kpis: DashboardKpis;
  sales7d: SalesPoint[];
  recentSales: RecentSale[];
  lowStock: LowStockProduct[];
  outOfStock: OutOfStockProduct[];
  nearExpiry: NearExpiryProduct[];
  expired: ExpiredProduct[];
}

const EMPTY: DashboardData = {
  kpis: {
    totalProducts: 0,
    todaySales: 0,
    inventoryValue: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    nearExpiryCount: 0,
    expiredCount: 0,
  },
  sales7d: [],
  recentSales: [],
  lowStock: [],
  outOfStock: [],
  nearExpiry: [],
  expired: [],
};

function startOfTodayISO(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function dayLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('en-PH', {
    weekday: 'short',
    day: 'numeric',
  });
}

function ymd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useDashboardData() {
  const [data, setData] = useState<DashboardData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch active products
      const { data: products, error: prodErr } = await supabase
        .from('products')
        .select('id, name, quantity, min_stock, cost_price, selling_price, expiration_date')
        .eq('is_active', true);
      if (prodErr) throw prodErr;

      const productRows = (products ?? []) as Pick<
        Product,
        'id' | 'name' | 'quantity' | 'min_stock' | 'cost_price' | 'expiration_date'
      >[];

      const totalProducts = productRows.length;

      // 2. Expiry classification first (used for inventory value exclusion)
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const expired: ExpiredProduct[] = [];
      const nearExpiry: NearExpiryProduct[] = [];
      let expiredCount = 0;
      let nearExpiryCount = 0;

      for (const p of productRows) {
        if (!p.expiration_date) continue;
        const exp = new Date(p.expiration_date);
        exp.setHours(0, 0, 0, 0);
        const daysLeft = Math.round((exp.getTime() - today.getTime()) / 86_400_000);

        if (daysLeft < 0) {
          expiredCount += 1;
          expired.push({
            id: p.id,
            name: p.name,
            expiration_date: p.expiration_date,
            days_overdue: Math.abs(daysLeft),
          });
        } else if (daysLeft <= 30) {
          nearExpiryCount += 1;
          nearExpiry.push({
            id: p.id,
            name: p.name,
            expiration_date: p.expiration_date,
            days_left: daysLeft,
          });
        }
      }
      expired.sort((a, b) => b.days_overdue - a.days_overdue);
      nearExpiry.sort((a, b) => a.days_left - b.days_left);

      // 3. Inventory value — exclude expired stock
      const inventoryValue = productRows
        .filter((p) => {
          if (!p.expiration_date) return true;
          const exp = new Date(p.expiration_date);
          exp.setHours(0, 0, 0, 0);
          return exp >= today;
        })
        .reduce((sum, p) => sum + Number(p.cost_price ?? 0) * Number(p.quantity ?? 0), 0);

      // 4. Low stock (has stock, at/below min) vs out of stock (0)
      const lowStockRows = productRows.filter(
        (p) =>
          Number(p.quantity) > 0 &&
          Number(p.quantity) <= Number(p.min_stock)
      );
      const lowStock = lowStockRows
        .slice(0, 5)
        .map((p) => ({
          id: p.id,
          name: p.name,
          quantity: Number(p.quantity),
          min_stock: Number(p.min_stock),
        }));

      const outOfStockRows = productRows.filter(
        (p) => Number(p.quantity) === 0
      );

      const outOfStock: OutOfStockProduct[] = outOfStockRows
        .slice(0, 5)
        .map((p) => ({
          id: p.id,
          name: p.name,
          min_stock: Number(p.min_stock),
        }));

      // 5. Today's sales
      const { data: todaySalesRows, error: todayErr } = await supabase
        .from('sales')
        .select('total_amount')
        .gte('created_at', startOfTodayISO());
      if (todayErr) throw todayErr;
      const todaySales = (todaySalesRows ?? []).reduce(
        (sum, s) => sum + Number(s.total_amount ?? 0),
        0
      );

      // 6. Last 7 days sales
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setHours(0, 0, 0, 0);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

      const { data: last7Rows, error: last7Err } = await supabase
        .from('sales')
        .select('created_at, total_amount')
        .gte('created_at', sevenDaysAgo.toISOString());
      if (last7Err) throw last7Err;

      const totalsByDay = new Map<string, number>();
      for (const s of last7Rows ?? []) {
        const key = ymd(new Date(s.created_at));
        totalsByDay.set(key, (totalsByDay.get(key) ?? 0) + Number(s.total_amount ?? 0));
      }
      const sales7d: SalesPoint[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(sevenDaysAgo);
        d.setDate(sevenDaysAgo.getDate() + i);
        const key = ymd(d);
        sales7d.push({
          date: key,
          label: dayLabel(d.toISOString()),
          total: Number((totalsByDay.get(key) ?? 0).toFixed(2)),
        });
      }

      // 7. Recent sales (last 5)
      const { data: recentRows, error: recentErr } = await supabase
        .from('sales')
        .select('id, created_at, total_amount, sale_items(id)')
        .order('created_at', { ascending: false })
        .limit(5);
      if (recentErr) throw recentErr;

      const recentSales: RecentSale[] = (recentRows ?? []).map((s) => ({
        id: s.id,
        created_at: s.created_at,
        total_amount: Number(s.total_amount ?? 0),
        item_count: Array.isArray(s.sale_items) ? s.sale_items.length : 0,
      }));

      setData({
        kpis: {
          totalProducts,
          todaySales,
          inventoryValue,
          lowStockCount: lowStockRows.length,
          outOfStockCount: outOfStockRows.length,
          nearExpiryCount,
          expiredCount,
        },
        sales7d,
        recentSales,
        lowStock,
        outOfStock,
        nearExpiry: nearExpiry.slice(0, 5),
        expired: expired.slice(0, 5),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load dashboard.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}