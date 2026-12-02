import React from 'react';
import { Button } from 'antd';

interface StudentDashboardHeaderProps {
  studentName?: string;
  college?: string;
}

export const StudentDashboardHeader: React.FC<StudentDashboardHeaderProps> = ({
  studentName,
  college,
}) => (
  <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-indigo-200/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
    <div>
      <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider">
        Student Portal
      </span>
      <h1 className="text-2xl sm:text-3xl font-black mt-2">Welcome back, {studentName}!</h1>
      <p className="text-indigo-100 text-xs sm:text-sm mt-1">
        {college ? `${college} · ` : ''}Manage your hostel stays, rent payments, and receipts
      </p>
    </div>
    <div className="flex gap-3">
      <Button
        type="default"
        size="large"
        onClick={() => (window.location.href = '/hostels')}
        className="rounded-xl font-bold bg-white text-indigo-700 hover:bg-indigo-50 border-none shadow-md"
      >
        Explore More Hostels
      </Button>
    </div>
  </div>
);
