import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  XCircle,
  Shield,
  User as UserIcon,
  Lock,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Modal } from '../../components/common/Modal';
import { RoleBadge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { User, UserRole } from '../../types';
import { usersApi } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateOnly } from '../../utils/formatters';

export const UserManagementPage: React.FC = () => {
  const { user: currentAdmin } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [activeFilter, setActiveFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal Create User State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('USER');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Status toggle confirmation
  const [userToToggle, setUserToToggle] = useState<User | null>(null);

  const pageSize = 10;

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const activeParam =
        activeFilter === 'true' ? true : activeFilter === 'false' ? false : undefined;
      const res = await usersApi.list({
        search: search.trim() || undefined,
        role: roleFilter || undefined,
        is_active: activeParam,
        page,
        page_size: pageSize,
      });
      setUsers(res.items);
      setTotal(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [page, roleFilter, activeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadUsers();
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newFullName || !newPassword) {
      setCreateError('All fields are required.');
      return;
    }

    setIsCreating(true);
    setCreateError('');

    try {
      await usersApi.create({
        email: newEmail.trim(),
        full_name: newFullName.trim(),
        password: newPassword,
        role: newRole,
      });
      showToast('success', `Created user account for ${newEmail}`);
      setIsCreateModalOpen(false);
      setNewEmail('');
      setNewFullName('');
      setNewPassword('');
      setNewRole('USER');
      loadUsers();
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Failed to create user.';
      setCreateError(typeof msg === 'string' ? msg : 'Validation error.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleStatusConfirm = async () => {
    if (!userToToggle) return;
    try {
      const newActive = !userToToggle.is_active;
      await usersApi.setStatus(userToToggle.id, newActive);
      showToast(
        'success',
        `User ${userToToggle.email} ${newActive ? 'activated' : 'deactivated'}.`
      );
      setUserToToggle(null);
      loadUsers();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to update user status.');
    }
  };

  const handleRoleChange = async (targetUser: User, newRoleVal: UserRole) => {
    try {
      await usersApi.setRole(targetUser.id, newRoleVal);
      showToast('success', `Updated ${targetUser.email} role to ${newRoleVal}.`);
      loadUsers();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to change role.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">User Directory & RBAC</h2>
          <p className="text-xs text-slate-500">
            Control platform authentication, activate/deactivate accounts, and adjust roles.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          size="md"
        >
          Add New User
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="w-full lg:w-72">
          <Input
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as any);
                setPage(1);
              }}
              className="text-xs font-medium rounded-lg border border-slate-200 px-2.5 py-1.5 bg-slate-50 text-slate-700 focus:outline-none focus:border-brand-500"
            >
              <option value="">All Roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="USER">USER</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status:</span>
            <select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs font-medium rounded-lg border border-slate-200 px-2.5 py-1.5 bg-slate-50 text-slate-700 focus:outline-none focus:border-brand-500"
            >
              <option value="">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Deactivated Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      {isLoading ? (
        <Spinner size="lg" text="Loading user directory..." />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="No user accounts matched your search criteria."
          actionText="Create User"
          onAction={() => setIsCreateModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">User</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Joined Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs shrink-0">
                            {u.full_name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{u.full_name}</p>
                            <p className="text-xs text-slate-400">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {u.id === currentAdmin?.id ? (
                          <RoleBadge role={u.role} />
                        ) : (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                            className="text-xs font-bold rounded-lg border border-slate-200 px-2 py-1 bg-white text-slate-800 focus:outline-none focus:border-brand-500"
                          >
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Deactivated</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {formatDateOnly(u.created_at)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {u.id !== currentAdmin?.id && (
                          <Button
                            variant="outline"
                            size="sm"
                            className={
                              u.is_active
                                ? 'text-red-700 hover:bg-red-50 border-red-200'
                                : 'text-emerald-700 hover:bg-emerald-50 border-emerald-200'
                            }
                            onClick={() => setUserToToggle(u)}
                          >
                            {u.is_active ? 'Deactivate' : 'Activate'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            currentPage={page}
            pageSize={pageSize}
            totalItems={total}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      )}

      {/* Create User Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New User Account"
        maxWidth="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <Input
            label="Full Name *"
            value={newFullName}
            onChange={(e) => setNewFullName(e.target.value)}
            placeholder="John Doe"
            disabled={isCreating}
          />

          <Input
            label="Email Address *"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="john@clouddesk.dev"
            disabled={isCreating}
          />

          <Input
            label="Initial Password *"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Must be 8+ chars (upper, lower, digit, symbol)"
            disabled={isCreating}
          />

          <Select
            label="Role *"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as UserRole)}
            options={[
              { value: 'USER', label: 'USER (Standard Member)' },
              { value: 'ADMIN', label: 'ADMIN (Full Access)' },
            ]}
            disabled={isCreating}
          />

          {createError && (
            <p className="text-xs text-red-600 font-medium bg-red-50 p-2.5 rounded-lg border border-red-200">
              {createError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isCreating}>
              Create User
            </Button>
          </div>
        </form>
      </Modal>

      {/* Toggle Status Confirmation */}
      <ConfirmDialog
        isOpen={!!userToToggle}
        onClose={() => setUserToToggle(null)}
        onConfirm={handleToggleStatusConfirm}
        title={userToToggle?.is_active ? 'Deactivate User Account' : 'Reactivate User Account'}
        message={
          userToToggle?.is_active
            ? `Are you sure you want to deactivate ${userToToggle?.email}? They will immediately be denied login access.`
            : `Reactivate account for ${userToToggle?.email}? They will regain platform access.`
        }
        confirmText={userToToggle?.is_active ? 'Deactivate' : 'Activate'}
        variant={userToToggle?.is_active ? 'danger' : 'primary'}
      />
    </div>
  );
};
