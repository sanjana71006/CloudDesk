import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  Filter,
  Eye,
  Calendar,
  User as UserIcon,
  Activity,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { AuditLog } from '../../types';
import { auditLogsApi } from '../../api/auditLogs';
import { formatDate } from '../../utils/formatters';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const pageSize = 15;

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const res = await auditLogsApi.list({
        action: actionFilter.trim() || undefined,
        resource_type: resourceFilter || undefined,
        page,
        page_size: pageSize,
      });
      setLogs(res.items);
      setTotal(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [page, resourceFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadLogs();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Security Audit Trail</h2>
        <p className="text-xs text-slate-500">
          Immutable system log capturing authorization, authentication, and data modifications.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="w-full lg:w-72">
          <Input
            placeholder="Search action name..."
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </form>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Resource:</span>
          <select
            value={resourceFilter}
            onChange={(e) => {
              setResourceFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs font-medium rounded-lg border border-slate-200 px-3 py-2 bg-slate-50 text-slate-700 focus:outline-none focus:border-brand-500"
          >
            <option value="">All Resources</option>
            <option value="AUTH">AUTH</option>
            <option value="USER">USER</option>
            <option value="PROJECT">PROJECT</option>
            <option value="TASK">TASK</option>
            <option value="DOCUMENT">DOCUMENT</option>
            <option value="SYSTEM">SYSTEM</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      {isLoading ? (
        <Spinner size="lg" text="Loading security audit records..." />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No audit events found"
          description="No events match your current filter parameters."
        />
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Event ID</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Resource</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {logs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono text-slate-400">#{l.id}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {formatDate(l.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                          {l.action}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-brand-50 text-brand-700 border border-brand-100">
                          {l.resource_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {l.user_email || (l.user_id ? `User #${l.user_id}` : 'Anonymous / System')}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">{l.ip_address || '—'}</td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLog(l)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          Inspect
                        </Button>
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

      {/* Detailed JSON Inspector Modal */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={`Audit Event #${selectedLog?.id} – ${selectedLog?.action}`}
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">Timestamp:</span>
              <strong className="text-slate-800 font-mono">
                {formatDate(selectedLog?.created_at)}
              </strong>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">IP Address:</span>
              <strong className="text-slate-800 font-mono">
                {selectedLog?.ip_address || 'Not recorded'}
              </strong>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">User Subject:</span>
              <strong className="text-slate-800">
                {selectedLog?.user_email || 'Anonymous / Unauthenticated'}
              </strong>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">Target Resource:</span>
              <strong className="text-slate-800">
                {selectedLog?.resource_type} (ID: {selectedLog?.resource_id || 'N/A'})
              </strong>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Sanitized Event Payload
            </label>
            <pre className="p-4 bg-slate-900 text-emerald-400 rounded-xl text-xs font-mono overflow-x-auto max-h-64 border border-slate-800">
              {JSON.stringify(selectedLog?.details || {}, null, 2)}
            </pre>
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setSelectedLog(null)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
