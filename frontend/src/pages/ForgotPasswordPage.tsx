import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Building2, Mail } from 'lucide-react';
import { Alert, Button, Input, message } from 'antd';
import { authApi } from '../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    try {
      setLoading(true);
      const response = await authApi.forgotPassword({ email });
      if (!response.data.success) {
        setErrorMessage(response.data.message || 'Could not request a password reset');
        return;
      }
      setSubmitted(true);
      message.success('Password reset instructions requested');
    } catch (error) {
      setErrorMessage(
        isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message || 'Could not request a password reset'
          : 'Could not request a password reset'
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
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Forgot your password?</h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter your email address and we’ll send reset instructions if an account exists.
          </p>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50">
          {errorMessage && (
            <Alert message={errorMessage} type="error" showIcon className="mb-4 text-xs rounded-xl" />
          )}
          {submitted ? (
            <Alert
              message="Check your inbox"
              description="If an account exists for that email, password reset instructions have been sent."
              type="success"
              showIcon
              className="rounded-xl"
            />
          ) : (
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
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  className="rounded-xl"
                  autoComplete="email"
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
                Send reset instructions
              </Button>
            </form>
          )}
          <div className="pt-6 mt-6 border-t border-slate-100 text-center text-xs text-slate-500">
            Remember your password?{' '}
            <Link to="/login" className="font-bold text-indigo-600 hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
