import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, LogIn, AlertCircle, Layers, Shield, User as UserIcon } from 'lucide-react';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-brand-500 selection:text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-brand-600 rounded-2xl text-white shadow-xl shadow-brand-600/30">
            <Layers className="w-6 h-6" />
          </div>
          <span className="font-bold text-2xl text-white tracking-tight">CloudDesk</span>
        </Link>
        <h2 className="text-xl font-bold text-slate-100 tracking-tight">Sign in to your account</h2>
        <p className="mt-2 text-xs text-slate-400">
          Or{' '}
          <Link to="/register" className="font-semibold text-brand-400 hover:text-brand-300">
            register a new workspace account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-950/90 py-8 px-6 sm:px-10 rounded-2xl border border-slate-800 shadow-2xl backdrop-blur-md">
          {error && (
            <div className="mb-5 flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Work Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                leftIcon={<Mail className="w-4 h-4" />}
                className="bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-brand-500"
                disabled={isLoading}
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                leftIcon={<Lock className="w-4 h-4" />}
                className="bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-brand-500"
                disabled={isLoading}
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                className="w-full shadow-lg shadow-brand-600/30"
                size="md"
                isLoading={isLoading}
                rightIcon={<LogIn className="w-4 h-4" />}
              >
                Sign In
              </Button>
            </div>
          </form>

          {/* Quick Demo Credentials Fill */}
          <div className="mt-6 pt-6 border-t border-slate-800 text-left">
            <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider mb-2.5">
              Quick Test Credentials
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill('admin@clouddesk.dev', 'AdminPass123!')}
                className="flex items-center gap-2 p-2 bg-slate-900 hover:bg-slate-800/80 rounded-lg border border-slate-700 text-left text-xs transition"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-200">Admin Demo</p>
                  <p className="text-[10px] text-slate-400">admin@clouddesk.dev</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('alice@clouddesk.dev', 'UserPass123!')}
                className="flex items-center gap-2 p-2 bg-slate-900 hover:bg-slate-800/80 rounded-lg border border-slate-700 text-left text-xs transition"
              >
                <UserIcon className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-200">User Demo</p>
                  <p className="text-[10px] text-slate-400">alice@clouddesk.dev</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
