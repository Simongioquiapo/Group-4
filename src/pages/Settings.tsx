import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';

export default function Settings() {
  const { profile, refreshProfile, user, isAdmin } = useAuth();
  const { success, error: toastError } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [saving, setSaving] = useState(false);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return toastError('Name cannot be empty.');
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim() })
        .eq('id', user.id);

      if (error) throw error;
      await refreshProfile();
      success('Profile updated successfully.');
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) return toastError('Password must be at least 6 characters.');
    if (newPassword !== confirmPassword) return toastError('Passwords do not match.');

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      success('Password changed successfully.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-lg font-semibold text-text-main">Settings</h2>
        <p className="text-sm text-text-sub">Manage your account and app preferences.</p>
      </div>

      <Card>
        <CardHeader title="Your Profile" subtitle="Update your display name." />
        <CardBody>
          <form onSubmit={handleSaveProfile} className="space-y-4 max-w-sm">
            <div>
              <label className="block text-sm text-text-sub mb-1.5">Email Address</label>
              <Input value={user?.email || ''} disabled className="opacity-60 cursor-not-allowed" />
              <p className="text-xs text-text-sub mt-1">Email addresses cannot be changed here.</p>
            </div>

            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Juan Dela Cruz"
            />

            <div>
              <label className="block text-sm text-text-sub mb-1.5">Role</label>
              <div className="inline-flex items-center px-3 py-2 bg-bg border border-border rounded-lg text-sm text-text-main capitalize">
                {profile?.role || 'employee'}
              </div>
              <p className="text-xs text-text-sub mt-1">Roles can only be changed by an Admin.</p>
            </div>

            <Button type="submit" loading={saving}>Save Changes</Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Change Password" subtitle="Update your account password." />
        <CardBody>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-sm">
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              minLength={6}
              required
            />
            <Button type="submit" loading={savingPassword}>Change Password</Button>
          </form>
        </CardBody>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader title="System Information" />
          <CardBody className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <span className="text-text-sub">App Version</span>
              <span className="text-text-main">SariStock v1.0.0</span>
            </div>
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <span className="text-text-sub">Database</span>
              <span className="text-text-main">Supabase (PostgreSQL)</span>
            </div>
            <div className="flex items-center justify-between pb-2">
              <span className="text-text-sub">Environment</span>
              <span className="text-text-main">Development</span>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}