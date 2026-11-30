import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, User, Mail, Lock, Phone, GraduationCap, ArrowRight } from 'lucide-react';
import { Input, Button, message, Alert, Radio } from 'antd';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();

  const initialRole = searchParams.get('role') === 'hosteladmin' ? 'hosteladmin' : 'student';

  const [role, setRole] = useState<'student' | 'hosteladmin'>(initialRole);
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [college, setCollege] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setErrorMsg('Name, email, and password are required fields');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const newUser = await register({
        name,
        email,
        password,
        phone,
        role,
        college,
        address,
      });

      message.success('Account created successfully!');
      if (newUser.role === 'hosteladmin') {
        navigate('/hostel-admin');
      } else {
        navigate('/student');
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[90vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-lg w-full space-y-6">
        
        {/* Brand Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-2xl font-black text-slate-900">HostelHub</span>
          </Link>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Create your account</h2>
          <p className="text-xs text-slate-500 mt-1">Join thousands of students and verified hostel owners</p>
        </div>

        {/* Main Card */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50">
          
          {/* Role selector tabs */}
          <div className="mb-6 p-1 bg-slate-100 rounded-xl grid grid-cols-2 text-center text-xs font-bold">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`py-2.5 rounded-lg transition-all ${
                role === 'student'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              🎓 Student / Resident
            </button>
            <button
              type="button"
              onClick={() => setRole('hosteladmin')}
              className={`py-2.5 rounded-lg transition-all ${
                role === 'hosteladmin'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              🏢 Hostel Owner / Admin
            </button>
          </div>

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
                Full Name *
              </label>
              <Input
                size="large"
                prefix={<User className="w-4 h-4 text-slate-400 mr-1" />}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Patel"
                className="rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address *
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password *
                </label>
                <Input.Password
                  size="large"
                  prefix={<Lock className="w-4 h-4 text-slate-400 mr-1" />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>
                <Input
                  size="large"
                  prefix={<Phone className="w-4 h-4 text-slate-400 mr-1" />}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 00000"
                  className="rounded-xl"
                />
              </div>
            </div>

            {role === 'student' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  College / University
                </label>
                <Input
                  size="large"
                  prefix={<GraduationCap className="w-4 h-4 text-slate-400 mr-1" />}
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g. National Institute of Technology"
                  className="rounded-xl"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Hostel / Business City & Address
                </label>
                <Input
                  size="large"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Koramangala, Bangalore"
                  className="rounded-xl"
                />
              </div>
            )}

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold h-12 text-sm shadow-md shadow-indigo-100 mt-2"
            >
              Register & Continue
            </Button>
          </form>

          <div className="pt-6 mt-6 border-t border-slate-100 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-indigo-600 hover:underline">
              Sign In
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
};
