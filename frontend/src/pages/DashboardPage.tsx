import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Clock,
  PlayCircle,
  CheckCircle2,
  AlertTriangle,
  FolderKanban,
  FileText,
  Plus,
  ArrowRight,
  UploadCloud,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { Button } from '../components/common/Button';
import { StatusBadge, PriorityBadge } from '../components/common/Badge';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { TaskModal } from '../components/tasks/TaskModal';
import { ProjectModal } from '../components/projects/ProjectModal';
import { DocumentUploadModal } from '../components/documents/DocumentUploadModal';
import { Task, Project, TaskStats } from '../types';
import { tasksApi } from '../api/tasks';
import { projectsApi } from '../api/projects';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const loadDashboardData = async () => {
    try {
      const [taskStats, taskList, projectList] = await Promise.all([
        tasksApi.getStats(),
        tasksApi.list({ page_size: 5 }),
        projectsApi.list({ page_size: 4, status: 'ACTIVE' }),
      ]);
      setStats(taskStats);
      setRecentTasks(taskList.items);
      setRecentProjects(projectList.items);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (isLoading) {
    return <Spinner size="lg" text="Loading dashboard metrics..." />;
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="inline-block px-3 py-1 bg-brand-500/20 text-brand-300 rounded-full text-xs font-semibold uppercase tracking-wider mb-2 border border-brand-500/30">
            Active Workspace
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {user?.full_name?.split(' ')[0]} 👋
          </h2>
          <p className="mt-1 text-sm text-slate-300 max-w-xl">
            Here is your daily overview of tasks, team deliverables, and secure project documents.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="bg-white/15 hover:bg-white/25 text-white border-white/25 focus:ring-offset-slate-900"
            onClick={() => setIsUploadModalOpen(true)}
            leftIcon={<UploadCloud className="w-4 h-4" />}
          >
            Upload Document
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="bg-white/15 hover:bg-white/25 text-white border-white/25 focus:ring-offset-slate-900"
            onClick={() => setIsProjectModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            New Project
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setIsTaskModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Task
          </Button>
        </div>
      </div>

      {/* Task Metrics Grid */}
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
          Task Health & Completion
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard
            title="Total Tasks"
            value={stats?.total_tasks ?? 0}
            icon={CheckSquare}
            color="blue"
            subtitle="All assigned tasks"
          />
          <StatCard
            title="To Do"
            value={stats?.pending_tasks ?? 0}
            icon={Clock}
            color="amber"
            subtitle="Pending start"
          />
          <StatCard
            title="In Progress"
            value={stats?.in_progress_tasks ?? 0}
            icon={PlayCircle}
            color="purple"
            subtitle="Active tasks"
          />
          <StatCard
            title="Completed"
            value={stats?.completed_tasks ?? 0}
            icon={CheckCircle2}
            color="emerald"
            subtitle="Resolved deliverables"
          />
          <StatCard
            title="Overdue"
            value={stats?.overdue_tasks ?? 0}
            icon={AlertTriangle}
            color="red"
            subtitle="Passed target date"
          />
        </div>
      </div>

      {/* Grid for Active Projects & Recent Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Active Projects */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-brand-600" />
              <span>Active Projects</span>
            </h3>
            <Link
              to="/projects"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <EmptyState
              title="No active projects"
              description="Get started by creating your first project space."
              actionText="Create Project"
              onAction={() => setIsProjectModalOpen(true)}
            />
          ) : (
            <div className="space-y-3">
              {recentProjects.map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="block p-4 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-md transition-all group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-slate-900 group-hover:text-brand-600 transition truncate">
                      {project.title}
                    </h4>
                    <StatusBadge status={project.status} />
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                    {project.description || 'No description provided.'}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-400 font-medium">
                    <span>{project.member_count} members</span>
                    <span>•</span>
                    <span>{project.task_count} tasks</span>
                    <span>•</span>
                    <span>{project.document_count} documents</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tasks */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-brand-600" />
              <span>Recent Tasks</span>
            </h3>
            <Link
              to="/tasks"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentTasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              description="Assign tasks to organize your team deliverables."
              actionText="Create Task"
              onAction={() => setIsTaskModalOpen(true)}
            />
          ) : (
            <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              {recentTasks.map((task) => (
                <div key={task.id} className="p-4 hover:bg-slate-50 transition flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm text-slate-800 truncate">{task.title}</span>
                      <PriorityBadge priority={task.priority} />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="truncate">{task.project_title || 'Project'}</span>
                      {task.due_date && (
                        <>
                          <span>•</span>
                          <span>Due {formatDate(task.due_date)}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={task.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSuccess={loadDashboardData}
      />
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSuccess={loadDashboardData}
      />
      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={loadDashboardData}
      />
    </div>
  );
};
