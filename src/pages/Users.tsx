import { useEffect, useState } from 'react';
import { Shield, User as UserIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import type { Profile } from '@/types/database';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Table, THead, TH, TBody, TR, TD } from '@/components/ui/Table';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

export default function Users() {
  const { user: currentUser } = useAuth();
  const { success, error: toastError } = useToast();
  
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (error) toastError('Failed to load users.');
    else setUsers(data as Profile[]);
    
    setLoading(false);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (userId === currentUser?.id) {
      return toastError('You cannot change your own role.');
    }

    const target = users.find(u => u.id === userId);
    if (target?.is_primary_admin) {
      return toastError('The primary admin account cannot be modified.');
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);
      if (error) throw error;
      success('User role updated.');
      fetchUsers();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-text-main">User Management</h2>
        <p className="text-sm text-text-sub">Manage roles and access for your team.</p>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Spinner /></div>
        ) : users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <Table>
            <THead>
              <TH>Name</TH>
              <TH>Joined</TH>
              <TH>Role</TH>
            </THead>
            <TBody>
              {users.map(u => {
                const isSelf = u.id === currentUser?.id;
                const isPrimaryAdmin = u.is_primary_admin === true;
                const isLocked = isSelf || isPrimaryAdmin;

                return (
                  <TR key={u.id}>
                    <TD>
                      <div className="font-medium">{u.full_name || 'No Name'}</div>
                      <div className="text-xs text-text-sub">
                        {isSelf ? '(You)' : isPrimaryAdmin ? 'Primary Admin' : 'User ID: ' + u.id.slice(0, 8)}
                      </div>
                    </TD>
                    <TD className="text-sm text-text-sub">{formatDate(u.created_at)}</TD>
                    <TD>
                      {isLocked ? (
                        <Badge tone="success">
                          <Shield className="w-3 h-3 mr-1" /> {u.role}
                        </Badge>
                      ) : (
                        <div className="w-32">
                          <Select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            options={[
                              { value: 'employee', label: 'Employee' },
                              { value: 'admin', label: 'Admin' },
                            ]}
                          />
                        </div>
                      )}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </div>
      <p className="text-xs text-text-sub">
        Note: To invite a new user, they must create an account via the Register page first. Then you can promote them to Admin here.
      </p>
    </div>
  );
}