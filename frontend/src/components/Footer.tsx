import React from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Building2 className="w-4 h-4" />
            </span>
            <span className="font-bold tracking-tight">Findely</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-xs font-medium text-slate-500" aria-label="Footer">
            <Link to="/hostels" className="hover:text-slate-900 transition-colors">Find hostels</Link>
            <Link to="/register?role=hosteladmin" className="hover:text-slate-900 transition-colors">For operators</Link>
            <Link to="/profile" className="hover:text-slate-900 transition-colors">Account</Link>
          </nav>

          <p className="text-[10px] text-slate-400 shrink-0">© {new Date().getFullYear()} Findely</p>
        </div>
      </div>
    </footer>
  );
};
