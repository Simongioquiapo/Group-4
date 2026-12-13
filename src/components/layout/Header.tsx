import { Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui/Badge';
import { initials } from '@/lib/utils';

const titles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/products': 'Products',
  '/categories': 'Categories',
  '/inventory': 'Inventory',
  '/sales': 'Sales',
  '/purchases': 'Purchases',
  '/suppliers': 'Suppliers',
  '/expiration': 'Expiration Monitoring',
  '/reports': 'Reports',
  '/users': 'User Management',
  '/settings': 'Settings',
};

interface Props {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: Props) {
  const { pathname } = useLocation();
  const { profile } = useAuth();
  const title = titles[pathname] ?? 'SariStock';

  return (
    <header className="sticky top-0 z-20 h-16 bg-bg/80 backdrop-blur border-b border-border flex items-center gap-3 px-4 md:px-6">
      <button
        onClick={onMenuClick}
        className="md:hidden text-text-sub hover:text-text-main p-1 -ml-1 rounded"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>
      <h1 className="text-base md:text-lg font-semibold text-text-main truncate">
        {title}
      </h1>
      <div className="ml-auto flex items-center gap-3">
        {profile?.role && (
          <Badge tone={profile.role === 'admin' ? 'success' : 'neutral'}>
            {profile.role === 'admin' ? 'Admin' : 'Employee'}
          </Badge>
        )}
        <div className="hidden sm:flex w-8 h-8 rounded-full bg-card border border-border items-center justify-center text-xs font-semibold text-text-main">
          {profile ? initials(profile.full_name || 'U') : '??'}
        </div>
      </div>
    </header>
  );
}