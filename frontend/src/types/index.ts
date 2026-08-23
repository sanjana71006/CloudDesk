export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type ProjectStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type ProjectMemberRole = 'MEMBER' | 'LEAD';

export interface ProjectMember {
  id: number;
  project_id: number;
  user_id: number;
  role_in_project: ProjectMemberRole;
  joined_at: string;
  user?: User;
}

export interface Project {
  id: number;
  title: string;
  description?: string | null;
  status: ProjectStatus;
  created_by_id: number;
  created_at: string;
  updated_at: string;
  creator?: User;
  member_count: number;
  task_count: number;
  document_count: number;
}

export interface ProjectDetail extends Project {
  members: ProjectMember[];
  tasks: Task[];
  documents: DocumentItem[];
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Task {
  id: number;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date?: string | null;
  project_id: number;
  creator_id: number;
  assignee_id?: number | null;
  created_at: string;
  updated_at: string;
  creator?: User;
  assignee?: User | null;
  project_title?: string;
}

export interface TaskStats {
  total_tasks: number;
  pending_tasks: number;
  in_progress_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
}

export interface DocumentItem {
  id: number;
  filename: string;
  original_name: string;
  file_size: number;
  mime_type: string;
  project_id: number;
  uploader_id: number;
  created_at: string;
  uploader?: User;
  project_title?: string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  details?: Record<string, any> | null;
  ip_address?: string | null;
  created_at: string;
  user_email?: string | null;
  user_full_name?: string | null;
}

export interface SystemStats {
  total_users: number;
  active_users: number;
  total_projects: number;
  active_projects: number;
  total_tasks: number;
  completed_tasks: number;
  total_documents: number;
  storage_used_bytes: number;
  recent_audit_logs: AuditLog[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}
