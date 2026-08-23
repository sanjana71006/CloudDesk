import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { LoginPage } from '../src/pages/LoginPage';
import { RegisterPage } from '../src/pages/RegisterPage';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { authApi } from '../src/api/auth';
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('../src/api/auth', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    getMe: vi.fn(),
  },
}));

describe('Authentication Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders login form and fills quick credentials', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <LoginPage />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText(/sign in to your account/i)).toBeInTheDocument();
    
    // Quick demo fill
    const adminDemoBtn = screen.getByText(/admin demo/i);
    fireEvent.click(adminDemoBtn);

    const emailInput = screen.getByPlaceholderText(/name@company.com/i) as HTMLInputElement;
    expect(emailInput.value).toBe('admin@clouddesk.dev');
  });

  it('renders registration form and displays password requirements', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <RegisterPage />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText(/create your account/i)).toBeInTheDocument();

    const passwordInputs = screen.getAllByPlaceholderText(/••••••••/i);
    fireEvent.change(passwordInputs[0], { target: { value: 'Short1!' } });

    expect(screen.getByText(/security criteria/i)).toBeInTheDocument();
  });
});
