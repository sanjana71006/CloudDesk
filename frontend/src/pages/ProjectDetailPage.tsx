import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  FolderKanban,
  CheckSquare,
  FileText,
  Users,
  Plus,
  ArrowLeft,
  Edit,
  Archive,
  Download,
  Trash2,
  Calendar,
  Shield,
  UploadCloud,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { StatusBadge, PriorityBadge } from '../components/common/Badge';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ProjectModal } from '../components/projects/ProjectModal';
import { MemberManagementModal } from '../components/projects/MemberManagementModal';
import { TaskModal } from '../components/tasks/TaskModal';
import { DocumentUploadModal } from '../components/documents/DocumentUploadModal';
import { ProjectDetail, Task, DocumentItem } from '../types';
import { projectsApi } from '../api/projects';
import { tasksApi } from '../api/tasks';
import { documentsApi } from '../api/documents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatDateOnly, formatBytes } from '../utils/formatters';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);

  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [activeTab, setActiveTab] = useState<'tasks' | 'documents' | 'members'>('tasks');
  const [isLoading, setIsLoading] = useState(true);

  // Modals & Dialogs
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Confirm Actions
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [docToDelete, setDocToDelete] = useState<DocumentItem | null>(null);
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = useState(false);

  const loadProject = async () => {
    setIsLoading(true);
    try {
      const data = await projectsApi.getById(projectId);
      setProject(data);
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to load project details.');
      navigate('/projects');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      loadProject();
    }
  }, [projectId]);

  const canManageProject = isAdmin || project?.created_by_id === user?.id;

  const handleArchiveProject = async () => {
    try {
      await projectsApi.archive(projectId);
      showToast('success', 'Project has been archived.');
      setIsArchiveConfirmOpen(false);
      loadProject();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to archive project.');
    }
  };

  const handleStatusChange = async (taskId: number, newStatus: any) => {
    try {
      await tasksApi.updateStatus(taskId, newStatus);
      showToast('success', 'Task status updated.');
      loadProject();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to update status.');
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;
    try {
      await tasksApi.delete(taskToDelete.id);
      showToast('success', 'Task deleted.');
      setTaskToDelete(null);
      loadProject();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to delete task.');
    }
  };

  const handleDeleteDocument = async () => {
    if (!docToDelete) return;
    try {
      await documentsApi.delete(docToDelete.id);
      showToast('success', 'Document deleted.');
      setDocToDelete(null);
      loadProject();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to delete document.');
    }
  };

  const handleDownloadDoc = async (doc: DocumentItem) => {
    try {
      await documentsApi.download(doc.id, doc.original_name);
      showToast('info', `Downloading ${doc.original_name}...`);
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to download file.');
    }
  };

  if (isLoading) {
    return <Spinner size="lg" text="Loading project workspace..." />;
  }

  if (!project) return null;

  return (
    <div className="space-y-6">
      {/* Back link & Top actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Projects</span>
        </Link>

        {canManageProject && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(true)}
              leftIcon={<Edit className="w-3.5 h-3.5" />}
            >
              Edit Project
            </Button>
            {project.status !== 'ARCHIVED' && (
              <Button
                variant="outline"
                size="sm"
                className="text-amber-700 hover:bg-amber-50 border-amber-200"
                onClick={() => setIsArchiveConfirmOpen(true)}
                leftIcon={<Archive className="w-3.5 h-3.5" />}
              >
                Archive
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Project Banner Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {project.title}
              </h2>
              <StatusBadge status={project.status} />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {project.description || 'No description provided for this project.'}
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-500 space-y-1.5 shrink-0">
            <p className="font-semibold text-slate-700">Project Meta</p>
            <p>Lead: <span className="text-slate-900 font-medium">{project.creator?.full_name}</span></p>
            <p>Created: <span className="text-slate-900 font-medium">{formatDateOnly(project.created_at)}</span></p>
            <p>Team: <span className="text-slate-900 font-medium">{project.members.length} members</span></p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 pt-4 gap-6">
          <button
            onClick={() => setActiveTab('tasks')}
            className={`pb-3 font-semibold text-sm flex items-center gap-2 border-b-2 transition ${
              activeTab === 'tasks'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Tasks ({project.tasks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 font-semibold text-sm flex items-center gap-2 border-b-2 transition ${
              activeTab === 'documents'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Documents ({project.documents.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('members')}
            className={`pb-3 font-semibold text-sm flex items-center gap-2 border-b-2 transition ${
              activeTab === 'members'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Team ({project.members.length})</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Tasks */}
      {activeTab === 'tasks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-800">Project Deliverables</h3>
            <Button
              size="sm"
              onClick={() => {
                setEditingTask(null);
                setIsTaskModalOpen(true);
              }}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Add Task
            </Button>
          </div>

          {project.tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks in this project"
              description="Create actionable deliverables and assign team members."
              actionText="Add First Task"
              onAction={() => {
                setEditingTask(null);
                setIsTaskModalOpen(true);
              }}
            />
          ) : (
            <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              {project.tasks.map((t) => (
                <div key={t.id} className="p-4 hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-sm text-slate-900">{t.title}</span>
                      <PriorityBadge priority={t.priority} />
                    </div>
                    {t.description && (
                      <p className="text-xs text-slate-500 line-clamp-1">{t.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-medium pt-1">
                      <span>Assignee: <strong className="text-slate-600">{t.assignee?.full_name || 'Unassigned'}</strong></span>
                      {t.due_date && (
                        <>
                          <span>•</span>
                          <span>Due: <strong className="text-slate-600">{formatDate(t.due_date)}</strong></span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <select
                      value={t.status}
                      onChange={(e) => handleStatusChange(t.id, e.target.value)}
                      className="text-xs font-semibold rounded-lg border border-slate-200 px-2.5 py-1.5 bg-slate-50 text-slate-700 focus:outline-none focus:border-brand-500"
                    >
                      <option value="TODO">TO DO</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>

                    <button
                      onClick={() => {
                        setEditingTask(t);
                        setIsTaskModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                      title="Edit task"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setTaskToDelete(t)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Delete task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Documents */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-800">Project Files & Attachments</h3>
            <Button
              size="sm"
              onClick={() => setIsUploadModalOpen(true)}
              leftIcon={<UploadCloud className="w-4 h-4" />}
            >
              Upload File
            </Button>
          </div>

          {project.documents.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No documents uploaded yet"
              description="Upload specifications, contracts, architecture diagrams, or logs (PDF, DOCX, TXT, PNG, JPG)."
              actionText="Upload Document"
              onAction={() => setIsUploadModalOpen(true)}
            />
          ) : (
            <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              {project.documents.map((doc) => (
                <div key={doc.id} className="p-4 hover:bg-slate-50/80 transition flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 bg-brand-50 text-brand-600 rounded-xl">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 truncate">{doc.original_name}</p>
                      <p className="text-xs text-slate-500">
                        {formatBytes(doc.file_size)} • Uploaded by {doc.uploader?.full_name || 'User'} on {formatDateOnly(doc.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadDoc(doc)}
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                    >
                      Download
                    </Button>
                    <button
                      onClick={() => setDocToDelete(doc)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Delete document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Team Members */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-800">Assigned Team Members</h3>
            {canManageProject && (
              <Button
                size="sm"
                onClick={() => setIsMemberModalOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Manage Team
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {project.members.map((m) => (
              <div
                key={m.id}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-sm shrink-0">
                    {m.user?.full_name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 truncate">
                      {m.user?.full_name || `User #${m.user_id}`}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{m.user?.email}</p>
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                    m.role_in_project === 'LEAD'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {m.role_in_project}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals & Dialogs */}
      <ProjectModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={loadProject}
        project={project}
      />
      <MemberManagementModal
        isOpen={isMemberModalOpen}
        onClose={() => setIsMemberModalOpen(false)}
        projectId={projectId}
        existingMembers={project.members}
        creatorId={project.created_by_id}
        onSuccess={loadProject}
      />
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSuccess={loadProject}
        task={editingTask}
        defaultProjectId={projectId}
      />
      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={loadProject}
        defaultProjectId={projectId}
      />

      <ConfirmDialog
        isOpen={isArchiveConfirmOpen}
        onClose={() => setIsArchiveConfirmOpen(false)}
        onConfirm={handleArchiveProject}
        title="Archive Project"
        message="Are you sure you want to archive this project? Members will still have read access."
        confirmText="Archive Project"
        variant="danger"
      />
      <ConfirmDialog
        isOpen={!!taskToDelete}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleDeleteTask}
        title="Delete Task"
        message={`Are you sure you want to delete "${taskToDelete?.title}"?`}
        confirmText="Delete Task"
        variant="danger"
      />
      <ConfirmDialog
        isOpen={!!docToDelete}
        onClose={() => setDocToDelete(null)}
        onConfirm={handleDeleteDocument}
        title="Delete Document"
        message={`Are you sure you want to permanently delete "${docToDelete?.original_name}"?`}
        confirmText="Delete Document"
        variant="danger"
      />
    </div>
  );
};
