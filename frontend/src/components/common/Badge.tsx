import React from 'react';
import { ProjectStatus, TaskStatus, TaskPriority, UserRole } from '../../types';
import { cn } from '../../utils/cn';

export interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | 'default'
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
    | 'purple';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'sm',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'px-2.5 py-0.5 text-xs font-medium',
    md: 'px-3 py-1 text-sm font-medium',
  };

  const variantClasses = {
    default: 'bg-slate-100 text-slate-700 border border-slate-200',
    primary: 'bg-brand-50 text-brand-700 border border-brand-200',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200',
    danger: 'bg-red-50 text-red-700 border border-red-200',
    info: 'bg-sky-50 text-sky-700 border border-sky-200',
    purple: 'bg-purple-50 text-purple-700 border border-purple-200',
  };

  return (
    <span className={cn('inline-flex items-center rounded-full', sizeClasses[size], variantClasses[variant], className)}>
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: ProjectStatus | TaskStatus }> = ({ status }) => {
  switch (status) {
    case 'ACTIVE':
    case 'IN_PROGRESS':
      return <Badge variant="info">{status.replace('_', ' ')}</Badge>;
    case 'COMPLETED':
      return <Badge variant="success">COMPLETED</Badge>;
    case 'ARCHIVED':
      return <Badge variant="default">ARCHIVED</Badge>;
    case 'TODO':
      return <Badge variant="default">TO DO</Badge>;
    default:
      return <Badge>{status}</Badge>;
  }
};

export const PriorityBadge: React.FC<{ priority: TaskPriority }> = ({ priority }) => {
  switch (priority) {
    case 'CRITICAL':
      return <Badge variant="danger">CRITICAL</Badge>;
    case 'HIGH':
      return <Badge variant="warning">HIGH</Badge>;
    case 'MEDIUM':
      return <Badge variant="primary">MEDIUM</Badge>;
    case 'LOW':
      return <Badge variant="default">LOW</Badge>;
    default:
      return <Badge>{priority}</Badge>;
  }
};

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => {
  if (role === 'ADMIN') {
    return <Badge variant="purple">ADMIN</Badge>;
  }
  return <Badge variant="default">USER</Badge>;
};
