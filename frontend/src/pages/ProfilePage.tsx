import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import { User as UserIcon, Lock, Upload } from 'lucide-react';
import { Input, Button, message, Tag, Avatar } from 'antd';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();

  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [college, setCollege] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [updatingProfile, setUpdatingProfile] = useState<boolean>(false);
  const [uploadingAvatar, setUploadingAvatar] = useState<boolean>(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [changingPassword, setChangingPassword] = useState<boolean>(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setCollege(user.college || '');
      setAddress(user.address || '');
    }
  }, [user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      message.error('Choose a JPG, PNG, or WebP image');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error('Image must be 5 MB or smaller');
      return;
    }

    try {
      setUploadingAvatar(true);
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await authApi.updateProfile(formData);
      if (!res.data.success) {
        message.error(res.data.message || 'Failed to upload profile photo');
        return;
      }

      await refreshUser();
      message.success('Profile photo updated');
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to upload profile photo');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setUpdatingProfile(true);
      const formData = new FormData();
      formData.append('name', name);
      formData.append('phone', phone);
      if (college) formData.append('college', college);
      if (address) formData.append('address', address);

      const res = await authApi.updateProfile(formData);
      if (res.data.success) {
        message.success('Profile details updated successfully');
        await refreshUser();
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      message.error('Please enter both current and new password');
      return;
    }
    if (newPassword.length < 6) {
      message.error('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      message.error('New passwords do not match');
      return;
    }

    try {
      setChangingPassword(true);
      const res = await authApi.changePassword({ currentPassword, newPassword });
      if (res.data.success) {
        message.success('Password changed successfully');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Account Settings
        </span>
        <h1 className="text-3xl font-black text-slate-900 mt-1">Personal Profile</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Update your contact details and manage your account security credentials.
        </p>
      </div>

      {/* User Info Overview Card */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar size={64} src={user?.avatar} className="bg-indigo-600 text-white font-bold text-xl shrink-0">
            {user?.name?.charAt(0)}
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-slate-900 break-words">{user?.name}</h3>
              <Tag color="purple" className="font-bold text-xs uppercase m-0">
                {user?.role}
              </Tag>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 break-all">{user?.email}</p>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
              aria-label="Upload profile photo"
            />
            <Button
              type="link"
              size="small"
              icon={<Upload className="w-3.5 h-3.5" />}
              loading={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              className="px-0 h-auto mt-1"
            >
              Change photo
            </Button>
          </div>
        </div>

        <div className="text-left sm:text-right text-xs text-slate-400 shrink-0">
          <span>Status: </span>
          <span className="font-bold text-emerald-600">Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Profile Update Form */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <UserIcon className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">Edit Details</h3>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <Input
                size="large"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email (Account Primary)
              </label>
              <Input
                size="large"
                value={user?.email}
                disabled
                className="rounded-xl bg-slate-50 text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Contact Phone
              </label>
              <Input
                size="large"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 00000"
                className="rounded-xl"
              />
            </div>

            {user?.role === 'student' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  College / University
                </label>
                <Input
                  size="large"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g. National Institute of Technology"
                  className="rounded-xl"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Permanent Address / City
              </label>
              <Input
                size="large"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Sector 42, Chandigarh"
                className="rounded-xl"
              />
            </div>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={updatingProfile}
              className="rounded-xl bg-indigo-600 font-bold mt-2"
            >
              Save Profile Changes
            </Button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Lock className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">Change Password</h3>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Current Password
              </label>
              <Input.Password
                size="large"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                New Password
              </label>
              <Input.Password
                size="large"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <Input.Password
                size="large"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="rounded-xl"
                required
              />
            </div>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={changingPassword}
              className="rounded-xl bg-slate-900 hover:bg-slate-800 font-bold mt-2"
            >
              Update Password
            </Button>
          </form>
        </div>

      </div>

    </div>
  );
};
