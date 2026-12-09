import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  FolderKanban,
  CheckSquare,
  FileText,
  HardDrive,
  Activity,
  ArrowRight,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { SystemStats } from '../../types';
import { statsApi } from '../../api/stats';
import { formatBytes, formatDate } from '../../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadStats = async () => {
    setIsLoading(true);
    try {
      const data = await statsApi.getOverview();
      setStats(data);
    } catch (err) {
      console.error('Failed to load admin stats', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (isLoading) {
    return <Spinner size="lg" text="Loading platform diagnostics..." />;
  }

  return (
    <div className="space-y-8">
      {/* Admin Header */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-amber-500/20">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-400/20 text-amber-300 rounded-full text-xs font-semibold uppercase tracking-wider mb-2 border border-amber-400/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Administrator Control Center</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Platform System Overview</h2>
          <p className="mt-1 text-sm text-slate-300 max-w-xl">
            Real-time telemetry, tenant volume, encrypted storage usage, and security audit activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/admin/users">
            <Button
              size="sm"
              variant="outline"
              className="bg-white/15 hover:bg-white/25 text-white border-white/25 focus:ring-offset-slate-900"
              leftIcon={<Users className="w-4 h-4" />}
            >
              Manage Users
            </Button>
          </Link>
          <Link to="/admin/audit-logs">
            <Button
              size="sm"
              variant="primary"
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
              leftIcon={<ShieldAlert className="w-4 h-4" />}
            >
              Audit Logs
            </Button>
          </Link>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
          Global System Telemetry
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Users"
            value={stats?.total_users ?? 0}
            icon={Users}
            color="blue"
            subtitle={`${stats?.active_users ?? 0} Active Users`}
          />
          <StatCard
            title="Projects Managed"
            value={stats?.total_projects ?? 0}
            icon={FolderKanban}
            color="purple"
            subtitle={`${stats?.active_projects ?? 0} Active Workspaces`}
          />
          <StatCard
            title="Total Tasks"
            value={stats?.total_tasks ?? 0}
            icon={CheckSquare}
            color="emerald"
            subtitle={`${stats?.completed_tasks ?? 0} Completed Tasks`}
          />
          <StatCard
            title="Storage Consumption"
            value={formatBytes(stats?.storage_used_bytes ?? 0)}
            icon={HardDrive}
            color="amber"
            subtitle={`${stats?.total_documents ?? 0} Total Files`}
          />
        </div>
      </div>

      {/* Recent Security Activity Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-600" />
            <span>Recent Security & Operational Events</span>
          </h3>
          <Link
            to="/admin/audit-logs"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <span>View full audit trail</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {stats?.recent_audit_logs?.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-mono text-slate-500">{formatDate(log.created_at)}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-600">{log.resource_type}</td>
                    <td className="py-3 px-4 text-slate-700 font-semibold">{log.user_email || 'Anonymous'}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{log.ip_address || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
