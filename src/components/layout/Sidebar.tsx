import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Boxes,
  ShoppingCart,
  Truck,
  Users2,
  CalendarClock,
  BarChart3,
  UserCog,
  Settings,
  LogOut,
  PackageSearch,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { cn, initials } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const nav: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/sales', label: 'Sales', icon: ShoppingCart },
  { to: '/purchases', label: 'Purchases', icon: Truck, adminOnly: true },
  { to: '/suppliers', label: 'Suppliers', icon: Users2, adminOnly: true },
  { to: '/expiration', label: 'Expiration', icon: CalendarClock },
  { to: '/reports', label: 'Reports', icon: BarChart3, adminOnly: true },
  { to: '/users', label: 'User Management', icon: UserCog, adminOnly: true },
  { to: '/settings', label: 'Settings', icon: Settings },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: Props) {
  const { profile, signOut } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      success('Signed out');
      setConfirmOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      <div
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden transition-opacity',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      <aside
        className={cn(
          'fixed md:sticky top-0 left-0 z-40 h-screen w-64 shrink-0',
          'bg-card border-r border-border flex flex-col',
          'transition-transform duration-200 md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-border">
          <div className="w-9 h-9 rounded-lg bg-bg border border-border flex items-center justify-center">
            <img src="../public/image/logo.png" alt="SariStock Logo" />
          </div>
          <div>
            <div className="text-sm font-semibold text-text-main">SariStock</div>
            <div className="text-[11px] text-text-sub leading-none mt-0.5">
              Inventory System
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {nav
            .filter((n) => !n.adminOnly || profile?.role === 'admin')
            .map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-text-sub hover:text-text-main hover:bg-border/40'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5 px-2 py-2 mb-1">
            <div className="w-8 h-8 rounded-full bg-bg border border-border flex items-center justify-center text-xs font-semibold text-text-main">
              {profile ? initials(profile.full_name || 'U') : '??'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm text-text-main truncate">
                {profile?.full_name || 'User'}
              </div>
              <div className="text-[11px] text-text-sub capitalize">
                {profile?.role ?? 'employee'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setConfirmOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-text-sub hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Sign-out confirmation dialog */}
      <ConfirmDialog
        open={confirmOpen}
        title="Sign out"
        message="Are you sure you want to sign out of SariStock?"
        confirmLabel="Sign out"
        cancelLabel="Cancel"
        danger
        loading={signingOut}
        onConfirm={handleSignOut}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}