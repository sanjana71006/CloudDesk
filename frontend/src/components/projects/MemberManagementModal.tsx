import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Select } from '../common/Select';
import { User, ProjectMember, ProjectMemberRole } from '../../types';
import { projectsApi } from '../../api/projects';
import { usersApi } from '../../api/users';
import { useToast } from '../../context/ToastContext';
import { UserPlus, Trash2, Shield, User as UserIcon } from 'lucide-react';

export interface MemberManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  existingMembers: ProjectMember[];
  creatorId: number;
  onSuccess: () => void;
}

export const MemberManagementModal: React.FC<MemberManagementModalProps> = ({
  isOpen,
  onClose,
  projectId,
  existingMembers,
  creatorId,
  onSuccess,
}) => {
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | ''>('');
  const [selectedRole, setSelectedRole] = useState<ProjectMemberRole>('MEMBER');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen) {
      loadUsers();
    }
  }, [isOpen, existingMembers]);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const allUsers = await usersApi.listAllMembers();
      const existingIds = new Set(existingMembers.map((m) => m.user_id));
      const candidates = allUsers.filter((u) => !existingIds.has(u.id));
      setAvailableUsers(candidates);
      if (candidates.length > 0) {
        setSelectedUserId(candidates[0].id);
      } else {
        setSelectedUserId('');
      }
    } catch {
      showToast('error', 'Failed to load user list.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;

    setIsAdding(true);
    try {
      await projectsApi.addMember(projectId, {
        user_id: Number(selectedUserId),
        role_in_project: selectedRole,
      });
      showToast('success', 'Team member added.');
      onSuccess();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to add member.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveMember = async (userId: number) => {
    try {
      await projectsApi.removeMember(projectId, userId);
      showToast('success', 'Member removed.');
      onSuccess();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to remove member.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Manage Project Team" maxWidth="lg">
      <div className="space-y-6">
        {/* Add Member Form */}
        <form onSubmit={handleAddMember} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
          <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">
            Add New Member
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 mb-1">Select User</label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(Number(e.target.value))}
                className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-brand-500 focus:outline-none"
                disabled={availableUsers.length === 0 || isAdding}
              >
                {availableUsers.length === 0 ? (
                  <option value="">No available users</option>
                ) : (
                  availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.email})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-3">
              <Select
                label="Role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as ProjectMemberRole)}
                options={[
                  { value: 'MEMBER', label: 'Member' },
                  { value: 'LEAD', label: 'Lead' },
                ]}
                disabled={availableUsers.length === 0 || isAdding}
              />
            </div>

            <div className="sm:col-span-3">
              <Button
                type="submit"
                size="md"
                className="w-full"
                leftIcon={<UserPlus className="w-4 h-4" />}
                isLoading={isAdding}
                disabled={!selectedUserId}
              >
                Add
              </Button>
            </div>
          </div>
        </form>

        {/* Existing Members List */}
        <div>
          <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">
            Current Members ({existingMembers.length})
          </h4>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {existingMembers.map((m) => (
              <div key={m.id} className="flex items-center justify-between p-3.5 bg-white hover:bg-slate-50 transition">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-bold">
                    {m.user?.full_name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800">
                        {m.user?.full_name || `User #${m.user_id}`}
                      </span>
                      {m.user_id === creatorId && (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                          Creator
                        </span>
                      )}
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          m.role_in_project === 'LEAD'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.role_in_project}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{m.user?.email}</p>
                  </div>
                </div>

                {m.user_id !== creatorId && (
                  <button
                    onClick={() => handleRemoveMember(m.user_id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Remove member"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
