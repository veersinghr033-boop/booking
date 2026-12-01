import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../services/api';
import { NotificationsDrawer } from './NotificationsDrawer';
import {
  Building2,
  Bell,
  User,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Home,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { Dropdown, Badge, Button, Avatar, Tag } from 'antd';
import type { MenuProps } from 'antd';
import { useLiveRefresh } from '../hooks/useLiveRefresh';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const fetchUnreadCount = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationApi.getAll();
      if (res.data.success) {
        setUnreadCount(res.data.unreadCount);
      }
    } catch (err) {
      // Ignore background errors
    }
  };

  useEffect(() => {
    fetchUnreadCount();
  }, [isAuthenticated]);

  useLiveRefresh(fetchUnreadCount, 30000, isAuthenticated);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'superadmin') return '/admin';
    if (user.role === 'hosteladmin') return '/hostel-admin';
    return '/student';
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'superadmin':
        return <Tag color="gold" className="text-[10px] m-0 font-bold uppercase">Super Admin</Tag>;
      case 'hosteladmin':
        return <Tag color="cyan" className="text-[10px] m-0 font-bold uppercase">Hostel Admin</Tag>;
      default:
        return <Tag color="blue" className="text-[10px] m-0 font-bold uppercase">Student</Tag>;
    }
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'user-info',
      label: (
        <div className="py-1 px-2 border-b border-slate-100">
          <p className="font-semibold text-slate-800 text-sm">{user?.name}</p>
          <p className="text-slate-500 text-xs truncate max-w-[180px]">{user?.email}</p>
          <div className="mt-1">{user?.role && getRoleBadge(user.role)}</div>
        </div>
      ),
      disabled: true,
    },
    {
      key: 'dashboard',
      icon: <LayoutDashboard className="w-4 h-4 text-indigo-600" />,
      label: (
        <span className="font-medium text-slate-700">
          {user?.role === 'superadmin' ? 'Super Admin Panel' : user?.role === 'hosteladmin' ? 'Hostel Dashboard' : 'Student Portal'}
        </span>
      ),
      onClick: () => navigate(getDashboardPath()),
    },
    {
      key: 'profile',
      icon: <User className="w-4 h-4 text-slate-500" />,
      label: <span className="font-medium text-slate-700">Profile Settings</span>,
      onClick: () => navigate('/profile'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogOut className="w-4 h-4 text-rose-500" />,
      label: <span className="font-medium text-rose-600">Sign Out</span>,
      onClick: handleLogout,
    },
  ];

  return (
    <>
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 h-16">
            
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform shrink-0">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg sm:text-xl font-bold leading-tight whitespace-nowrap bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  HostelHub
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-slate-400 font-semibold whitespace-nowrap leading-none mt-0.5">
                  Living & Booking
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-6">
              <Link
                to="/hostels"
                className={`text-sm font-semibold transition-colors ${
                  location.pathname === '/hostels'
                    ? 'text-indigo-600'
                    : 'text-slate-600 hover:text-indigo-600'
                }`}
              >
                Find Hostels
              </Link>

              {user?.role === 'student' && (
                <Link
                  to="/student"
                  className={`text-sm font-semibold transition-colors ${
                    location.pathname.startsWith('/student')
                      ? 'text-indigo-600'
                      : 'text-slate-600 hover:text-indigo-600'
                  }`}
                >
                  My Stays & Bookings
                </Link>
              )}

              {user?.role === 'hosteladmin' && (
                <Link
                  to="/hostel-admin"
                  className={`text-sm font-semibold transition-colors ${
                    location.pathname.startsWith('/hostel-admin')
                      ? 'text-indigo-600'
                      : 'text-slate-600 hover:text-indigo-600'
                  }`}
                >
                  Hostel Management
                </Link>
              )}

              {user?.role === 'superadmin' && (
                <Link
                  to="/admin"
                  className={`text-sm font-semibold transition-colors ${
                    location.pathname.startsWith('/admin')
                      ? 'text-indigo-600'
                      : 'text-slate-600 hover:text-indigo-600'
                  }`}
                >
                  Platform Admin
                </Link>
              )}
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {isAuthenticated ? (
                <>
                  {/* Notifications bell */}
                  <button
                    type="button"
                    aria-label="Notifications"
                    className="relative p-2 mr-1 rounded-full text-slate-600 hover:text-indigo-600 hover:bg-slate-100 transition-colors flex items-center justify-center shrink-0"
                    onClick={() => setDrawerOpen(true)}
                  >
                    <Badge count={unreadCount} overflowCount={9} size="small" offset={[2, -2]}>
                      <Bell className="w-5 h-5 text-slate-700" />
                    </Badge>
                  </button>

                  {/* Role Dashboard Quick Button */}
                  <Button
                    type="primary"
                    size="middle"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 shadow-sm shrink-0"
                    onClick={() => navigate(getDashboardPath())}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Dashboard</span>
                  </Button>

                  {/* Profile Dropdown */}
                  <Dropdown menu={{ items: menuItems }} placement="bottomRight" arrow>
                    <div className="flex items-center p-0.5 sm:p-1 sm:pl-2.5 sm:gap-2 rounded-full border border-slate-200 hover:border-indigo-300 bg-white hover:bg-slate-50 cursor-pointer transition-all shrink-0">
                      <span className="text-xs font-semibold text-slate-700 hidden sm:inline max-w-[100px] truncate">
                        {user?.name?.split(' ')[0]}
                      </span>
                      <Avatar
                        src={user?.avatar}
                        size={32}
                        className="bg-indigo-100 text-indigo-700 font-semibold shrink-0"
                      >
                        {user?.name?.charAt(0)}
                      </Avatar>
                    </div>
                  </Dropdown>
                </>
              ) : (
                <div className="hidden sm:flex items-center gap-2.5">
                  <Link to="/login">
                    <Button type="default" className="rounded-xl font-medium text-slate-700 border-slate-300 hover:border-indigo-500">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button type="primary" className="rounded-xl font-medium bg-indigo-600 hover:bg-indigo-700 shadow-sm">
                      Get Started
                    </Button>
                  </Link>
                </div>
              )}

              {/* Mobile hamburger */}
              <button
                type="button"
                aria-label="Toggle Menu"
                className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-3">
            <Link
              to="/hostels"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-semibold text-slate-700 hover:text-indigo-600"
            >
              Browse Hostels
            </Link>
            {isAuthenticated && (
              <Link
                to={getDashboardPath()}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-base font-semibold text-indigo-600"
              >
                Go to Dashboard
              </Link>
            )}
            {!isAuthenticated && (
              <div className="pt-2 flex flex-col gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button block>Sign In</Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button type="primary" block>Register</Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Notifications Drawer */}
      <NotificationsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onRefreshCount={fetchUnreadCount}
      />
    </>
  );
};
