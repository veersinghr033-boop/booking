import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Heart, Shield, Award, Phone, Mail, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          
          {/* Brand info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold text-white">HostelHub</span>
            </Link>
            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              The premier modern hostel accommodation booking and management platform. Finding safe, verified, and community-driven student residencies has never been easier.
            </p>
            <div className="flex items-center gap-4 text-xs text-slate-400 pt-2">
              <span className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-indigo-400" /> 100% Verified Hostels</span>
              <span className="flex items-center gap-1.5"><Award className="w-4 h-4 text-emerald-400" /> Zero Brokerage</span>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wider uppercase text-xs">Explore</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/hostels" className="hover:text-white transition-colors">All Hostels</Link></li>
              <li><Link to="/hostels?city=Bangalore" className="hover:text-white transition-colors">Bangalore Hostels</Link></li>
              <li><Link to="/hostels?city=Pune" className="hover:text-white transition-colors">Pune Residencies</Link></li>
              <li><Link to="/hostels?genderType=girls" className="hover:text-white transition-colors">Girls Hostels</Link></li>
              <li><Link to="/hostels?genderType=boys" className="hover:text-white transition-colors">Boys Hostels</Link></li>
            </ul>
          </div>

          {/* For Admins */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wider uppercase text-xs">For Partners</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/register?role=hosteladmin" className="hover:text-white transition-colors">List Your Hostel</Link></li>
              <li><Link to="/hostel-admin" className="hover:text-white transition-colors">Admin Dashboard</Link></li>
              <li><Link to="/admin" className="hover:text-white transition-colors">Super Admin Portal</Link></li>
              <li><a href="#rules" className="hover:text-white transition-colors">Safety Guidelines</a></li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wider uppercase text-xs">Contact & Help</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-indigo-400" />
                <span>+91 98765 00001</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" />
                <span>support@hostelhub.com</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-400" />
                <span>Bangalore & Pune, India</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} HostelHub Technologies Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-300 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-300 cursor-pointer">Cancellation Rules</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
