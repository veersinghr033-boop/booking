import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Building2, Lock } from 'lucide-react';
import { Alert, Button, Input, message } from 'antd';
import { authApi, clearAuthStorage } from '../services/api';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    if (!token) {
      setErrorMessage('This password reset link is invalid or incomplete.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const response = await authApi.resetPassword({ token, password });
      if (!response.data.success) {
        setErrorMessage(response.data.message || 'Could not reset your password');
        return;
      }
      clearAuthStorage();
      window.dispatchEvent(new CustomEvent('auth:session-expired'));
      message.success('Password reset successfully. Please sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      setErrorMessage(
        isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message || 'Could not reset your password'
          : 'Could not reset your password'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-2xl font-black text-slate-900">HostelHub</span>
          </Link>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Choose a new password</h1>
          <p className="text-xs text-slate-500 mt-1">Use at least 6 characters.</p>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50">
          {errorMessage && (
            <Alert message={errorMessage} type="error" showIcon className="mb-4 text-xs rounded-xl" />
          )}
          {!token ? (
            <Alert
              message="Reset link is invalid"
              description="Request a new password reset link to continue."
              type="warning"
              showIcon
              className="rounded-xl"
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <Input.Password
                  size="large"
                  prefix={<Lock className="w-4 h-4 text-slate-400 mr-1" />}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                  className="rounded-xl"
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Confirm New Password
                </label>
                <Input.Password
                  size="large"
                  prefix={<Lock className="w-4 h-4 text-slate-400 mr-1" />}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Enter your new password again"
                  className="rounded-xl"
                  autoComplete="new-password"
                  required
                />
              </div>
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={loading}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold h-12 text-sm"
              >
                Reset password
              </Button>
            </form>
          )}
          <div className="pt-6 mt-6 border-t border-slate-100 text-center text-xs text-slate-500">
            Need a new reset link?{' '}
            <Link to="/forgot-password" className="font-bold text-indigo-600 hover:underline">
              Request one
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
