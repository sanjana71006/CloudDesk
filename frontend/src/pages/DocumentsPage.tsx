import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  UploadCloud,
  Download,
  Trash2,
  Calendar,
  User as UserIcon,
  FileType,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { Pagination } from '../components/common/Pagination';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DocumentUploadModal } from '../components/documents/DocumentUploadModal';
import { DocumentItem } from '../types';
import { documentsApi } from '../api/documents';
import { useToast } from '../context/ToastContext';
import { formatBytes, formatDateOnly } from '../utils/formatters';

export const DocumentsPage: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<DocumentItem | null>(null);
  const { showToast } = useToast();

  const pageSize = 10;

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const res = await documentsApi.list({
        search: search.trim() || undefined,
        page,
        page_size: pageSize,
      });
      setDocuments(res.items);
      setTotal(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadDocuments();
  };

  const handleDownload = async (doc: DocumentItem) => {
    try {
      showToast('info', `Downloading ${doc.original_name}...`);
      await documentsApi.download(doc.id, doc.original_name);
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to download document.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!docToDelete) return;
    try {
      await documentsApi.delete(docToDelete.id);
      showToast('success', 'Document deleted successfully.');
      setDocToDelete(null);
      loadDocuments();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to delete document.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Document Vault</h2>
          <p className="text-xs text-slate-500">
            Securely upload, manage, and download verified project attachments.
          </p>
        </div>

        <Button
          onClick={() => setIsUploadOpen(true)}
          leftIcon={<UploadCloud className="w-4 h-4" />}
          size="md"
        >
          Upload Document
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="w-full sm:w-80">
          <Input
            placeholder="Search filenames..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </form>
      </div>

      {/* Documents Table */}
      {isLoading ? (
        <Spinner size="lg" text="Loading document vault..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents found"
          description={
            search
              ? 'No documents matched your search.'
              : 'Upload project specifications, attachments, or images.'
          }
          actionText="Upload Document"
          onAction={() => setIsUploadOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Document Name</th>
                    <th className="py-3.5 px-4">Project</th>
                    <th className="py-3.5 px-4">Size</th>
                    <th className="py-3.5 px-4">Uploader</th>
                    <th className="py-3.5 px-4">Uploaded Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-brand-50 text-brand-600 rounded-lg shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <span className="font-semibold text-slate-900 truncate max-w-xs">
                            {doc.original_name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        {doc.project_title || 'Project'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs">
                        {formatBytes(doc.file_size)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 text-xs">
                        {doc.uploader?.full_name || 'System User'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs">
                        {formatDateOnly(doc.created_at)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload(doc)}
                            leftIcon={<Download className="w-3.5 h-3.5" />}
                          >
                            Download
                          </Button>
                          <button
                            onClick={() => setDocToDelete(doc)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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

      {/* Upload Modal */}
      <DocumentUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={loadDocuments}
      />

      <ConfirmDialog
        isOpen={!!docToDelete}
        onClose={() => setDocToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Document"
        message={`Are you sure you want to permanently delete "${docToDelete?.original_name}"?`}
        confirmText="Delete Document"
        variant="danger"
      />
    </div>
  );
};
