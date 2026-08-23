import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { DashboardPage } from '../src/pages/DashboardPage';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { tasksApi } from '../src/api/tasks';
import { projectsApi } from '../src/api/projects';
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('../src/api/tasks', () => ({
  tasksApi: {
    getStats: vi.fn(),
    list: vi.fn(),
  },
}));

vi.mock('../src/api/projects', () => ({
  projectsApi: {
    list: vi.fn(),
  },
}));

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches and displays task health statistics', async () => {
    (tasksApi.getStats as any).mockResolvedValue({
      total_tasks: 12,
      pending_tasks: 4,
      in_progress_tasks: 5,
      completed_tasks: 3,
      overdue_tasks: 1,
    });
    (tasksApi.list as any).mockResolvedValue({ items: [], total: 0 });
    (projectsApi.list as any).mockResolvedValue({ items: [], total: 0 });

    render(
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <DashboardPage />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Total Tasks')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('Pending start')).toBeInTheDocument();
    });
  });
});
