import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, Mail, Lock, Sparkles, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { Input, Button, message, Alert } from 'antd';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const from = (location.state as any)?.from?.pathname;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please enter both email and password');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const loggedInUser = await login({ email, password });
      message.success(`Welcome back, ${loggedInUser.name}!`);

      if (from) {
        navigate(from, { replace: true });
      } else if (loggedInUser.role === 'superadmin') {
        navigate('/admin');
      } else if (loggedInUser.role === 'hosteladmin') {
        navigate('/hostel-admin');
      } else {
        navigate('/student');
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full space-y-6">
        
        {/* Brand Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-2xl font-black text-slate-900">HostelHub</span>
          </Link>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Sign in to your account</h2>
          <p className="text-xs text-slate-500 mt-1">Access your dashboard, bookings, or hostel management</p>
        </div>

        {/* Demo Accounts Helper Card */}
        <div className="bg-indigo-50/70 p-4 rounded-2xl border border-indigo-100 text-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-indigo-900 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Quick Demo Accounts (Click to Fill)
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('superadmin@hostelhub.com', 'Admin@12345')}
              className="py-1.5 px-2 bg-white rounded-lg border border-indigo-200 hover:border-indigo-500 text-indigo-900 font-bold text-[11px] transition-all"
            >
              👑 Super Admin
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('admin.skyline@hostelhub.com', 'Hostel@12345')}
              className="py-1.5 px-2 bg-white rounded-lg border border-indigo-200 hover:border-indigo-500 text-indigo-900 font-bold text-[11px] transition-all"
            >
              🏢 Hostel Admin
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('student@hostelhub.com', 'Student@12345')}
              className="py-1.5 px-2 bg-white rounded-lg border border-indigo-200 hover:border-indigo-500 text-indigo-900 font-bold text-[11px] transition-all"
            >
              🎓 Student
            </button>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50">
          {errorMsg && (
            <Alert
              message={errorMsg}
              type="error"
              showIcon
              className="mb-4 text-xs rounded-xl"
            />
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <Input
                size="large"
                prefix={<Mail className="w-4 h-4 text-slate-400 mr-1" />}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <Input.Password
                size="large"
                prefix={<Lock className="w-4 h-4 text-slate-400 mr-1" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="rounded-xl"
                required
              />
            </div>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold h-12 text-sm shadow-md shadow-indigo-100 mt-2"
            >
              Sign In
            </Button>
          </form>

          <div className="pt-6 mt-6 border-t border-slate-100 text-center text-xs text-slate-500">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-bold text-indigo-600 hover:underline">
              Register here
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};
