import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  LogIn,
  AlertCircle,
  Layers,
  Shield,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await login(email.trim(), password);
      showToast('success', 'Welcome back to CloudDesk!', 'Login Successful');
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Invalid email or password.';
      setError(typeof msg === 'string' ? msg : 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = (fillEmail: string, fillPass: string) => {
    setEmail(fillEmail);
    setPassword(fillPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-brand-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 selection:bg-brand-500 selection:text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-3 mb-5 group">
          <div className="p-2.5 bg-brand-600 rounded-2xl text-white shadow-xl shadow-brand-600/30 group-hover:bg-brand-500 transition">
            <Layers className="w-6 h-6" />
          </div>
          <span className="font-bold text-2xl text-white tracking-tight">CloudDesk</span>
        </Link>
        <h2 className="text-2xl font-bold text-white tracking-tight">Sign in to your account</h2>
        <p className="mt-2 text-sm text-slate-300">
          Or{' '}
          <Link to="/register" className="font-semibold text-brand-400 hover:text-brand-300 underline-offset-4 hover:underline">
            register a new workspace account
          </Link>
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white text-slate-900 py-8 px-6 sm:px-9 rounded-2xl border border-slate-200/90 shadow-2xl">
          {error && (
            <div className="mb-5 flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Work Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              leftIcon={<Mail className="w-4 h-4" />}
              disabled={isLoading}
              autoFocus
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock className="w-4 h-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="p-1 text-slate-400 hover:text-slate-600 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              disabled={isLoading}
            />

            <div className="pt-2">
              <Button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold shadow-md shadow-brand-600/20"
                size="md"
                isLoading={isLoading}
                rightIcon={<LogIn className="w-4 h-4" />}
              >
                Sign In
              </Button>
            </div>
          </form>

          {/* Quick Demo Credentials Fill */}
          <div className="mt-6 pt-5 border-t border-slate-200 text-left">
            <p className="text-[11px] font-bold uppercase text-slate-500 tracking-wider mb-2.5">
              Quick Test Credentials
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickFill('admin@clouddesk.dev', 'AdminPass123!')}
                className="flex items-center gap-2.5 p-2.5 bg-slate-50 hover:bg-brand-50/70 rounded-xl border border-slate-200 hover:border-brand-300 text-left text-xs transition"
              >
                <div className="p-1.5 rounded-lg bg-amber-100 text-amber-700 shrink-0">
                  <Shield className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">Admin Demo</p>
                  <p className="text-[11px] text-slate-500 truncate">admin@clouddesk.dev</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('alice@clouddesk.dev', 'UserPass123!')}
                className="flex items-center gap-2.5 p-2.5 bg-slate-50 hover:bg-brand-50/70 rounded-xl border border-slate-200 hover:border-brand-300 text-left text-xs transition"
              >
                <div className="p-1.5 rounded-lg bg-brand-100 text-brand-700 shrink-0">
                  <UserIcon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">User Demo</p>
                  <p className="text-[11px] text-slate-500 truncate">alice@clouddesk.dev</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
