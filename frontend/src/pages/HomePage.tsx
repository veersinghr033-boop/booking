import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { hostelApi } from '../services/api';
import { Hostel } from '../types';
import { HostelCard } from '../components/HostelCard';
import {
  Search,
  MapPin,
  Building2,
  Shield,
  Utensils,
  Wifi,
  Sparkles,
  ArrowRight,
  Users,
  CheckCircle2,
  Star,
} from 'lucide-react';
import { Select, Button, Spin } from 'antd';
import { useLiveRefresh } from '../hooks/useLiveRefresh';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [featuredHostels, setFeaturedHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search state
  const [city, setCity] = useState<string>('all');
  const [genderType, setGenderType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchHostels = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await hostelApi.getAll({ limit: 6 });
      if (res.data.success) {
        setFeaturedHostels(res.data.hostels);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostels();
  }, []);

  useLiveRefresh(() => fetchHostels(true), 30000);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (city && city !== 'all') params.append('city', city);
    if (genderType && genderType !== 'all') params.append('genderType', genderType);
    if (searchQuery.trim()) params.append('search', searchQuery.trim());
    navigate(`/hostels?${params.toString()}`);
  };

  const cities = [
    { name: 'Bangalore', count: '12+ Campuses', img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=600&q=80' },
    { name: 'Pune', count: '18+ Campuses', img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=600&q=80' },
    { name: 'Delhi', count: '25+ Campuses', img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=600&q=80' },
    { name: 'Mumbai', count: '15+ Campuses', img: 'https://images.unsplash.com/photo-1566552881560-0be862a7c445?auto=format&fit=crop&w=600&q=80' },
  ];

  return (
    <div className="space-y-20 pb-20">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 pt-16 pb-24 md:pt-24 md:pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            
            {/* Tagline Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 text-indigo-700 text-xs font-bold mb-6 border border-indigo-200 shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Next-Gen Student & Youth Accommodation</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
              Find your ideal hostel,{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                feel right at home.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Verified residencies, hygienic 3-time meals, high-speed WiFi, and biometric security. Book directly without middleman brokerages.
            </p>

            {/* Main Search Bar Card */}
            <div className="mt-10 p-3 sm:p-4 bg-white rounded-2xl shadow-xl shadow-indigo-100/60 border border-slate-200/80 max-w-4xl mx-auto text-left">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                
                {/* Search Text */}
                <div className="sm:col-span-5 px-3 py-1 border-b sm:border-b-0 sm:border-r border-slate-200">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                    Search Location or Hostel
                  </label>
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="e.g. Koramangala, Skyline, Viman Nagar..."
                      className="w-full text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
                      onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    />
                  </div>
                </div>

                {/* City Filter */}
                <div className="sm:col-span-3 px-3 py-1 border-b sm:border-b-0 sm:border-r border-slate-200">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                    City
                  </label>
                  <Select
                    value={city}
                    onChange={setCity}
                    className="w-full font-medium"
                    variant="borderless"
                    options={[
                      { value: 'all', label: 'All Cities' },
                      { value: 'Bangalore', label: 'Bangalore' },
                      { value: 'Pune', label: 'Pune' },
                      { value: 'Delhi', label: 'Delhi' },
                      { value: 'Mumbai', label: 'Mumbai' },
                    ]}
                  />
                </div>

                {/* Gender Type */}
                <div className="sm:col-span-2 px-3 py-1">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                    Gender
                  </label>
                  <Select
                    value={genderType}
                    onChange={setGenderType}
                    className="w-full font-medium"
                    variant="borderless"
                    options={[
                      { value: 'all', label: 'Any' },
                      { value: 'boys', label: 'Boys' },
                      { value: 'girls', label: 'Girls' },
                      { value: 'coed', label: 'Co-ed' },
                    ]}
                  />
                </div>

                {/* Search Button */}
                <div className="sm:col-span-2">
                  <Button
                    type="primary"
                    size="large"
                    block
                    onClick={handleSearch}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 h-12 font-bold shadow-md shadow-indigo-200 flex items-center justify-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    <span>Search</span>
                  </Button>
                </div>

              </div>
            </div>

            {/* Quick stats under search */}
            <div className="mt-8 flex flex-wrap justify-center items-center gap-6 sm:gap-10 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Zero Brokerage Fees
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Instant Online Booking & Receipts
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Real-Time Bed Availability
              </span>
            </div>

          </div>
        </div>
      </section>

      {/* Featured Cities Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Popular Student Hubs
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              Explore Top Academic Cities
            </h2>
          </div>
          <Link
            to="/hostels"
            className="text-sm font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {cities.map((c, i) => (
            <div
              key={i}
              onClick={() => navigate(`/hostels?city=${c.name}`)}
              className="group relative h-48 rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-lg transition-all"
            >
              <img
                src={c.img}
                alt={c.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent"></div>
              <div className="absolute bottom-4 left-4 text-white">
                <h4 className="text-lg font-bold group-hover:text-indigo-300 transition-colors">
                  {c.name}
                </h4>
                <p className="text-xs text-slate-300">{c.count}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Hostels Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Handpicked Living
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              Top Rated Verified Hostels
            </h2>
          </div>
          <Link
            to="/hostels"
            className="text-sm font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            <span>Browse All Hostels</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center items-center">
            <Spin size="large" />
          </div>
        ) : featuredHostels.length === 0 ? (
          <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200">
            <Building2 className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <p className="font-semibold text-slate-700">No hostels listed yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredHostels.map((hostel) => (
              <HostelCard key={hostel._id} hostel={hostel} />
            ))}
          </div>
        )}
      </section>

      {/* Why Choose HostelHub Features */}
      <section className="bg-slate-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
              The HostelHub Standard
            </span>
            <h2 className="text-3xl font-black text-white mt-1">
              Everything Students Need to Thrive
            </h2>
            <p className="text-slate-400 text-sm mt-3">
              We vet every hostel partner physically to ensure standards for cleanliness, safety, and community culture.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-800/60 p-8 rounded-2xl border border-slate-700/60 hover:border-indigo-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-5">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">24/7 Security & Wardens</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Biometric door locks, continuous CCTV monitoring, security personnel, and verified resident access for complete peace of mind.
              </p>
            </div>

            <div className="bg-slate-800/60 p-8 rounded-2xl border border-slate-700/60 hover:border-indigo-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-5">
                <Utensils className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Homestyle Buffet Meals</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Nutritious breakfast, lunch, and dinner cooked fresh in sanitized kitchens with rotating weekly regional menus.
              </p>
            </div>

            <div className="bg-slate-800/60 p-8 rounded-2xl border border-slate-700/60 hover:border-indigo-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-5">
                <Wifi className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">High-Speed WiFi & Study Pods</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Dual redundant optical fiber connections with power backup so your online classes, coding sessions, and exams never drop.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Hostel Owner / Admin CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-violet-900 rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl shadow-indigo-900/20">
          <div className="space-y-3 max-w-xl">
            <span className="px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-bold uppercase tracking-wider">
              Hostel Owners & Operators
            </span>
            <h3 className="text-2xl sm:text-3xl font-black text-white">
              List your hostel & automate 100% of your bookings
            </h3>
            <p className="text-indigo-200 text-sm leading-relaxed">
              Accept online booking requests, manage room inventories, track resident check-ins, and receive digital payments directly to your bank account.
            </p>
          </div>
          <div className="shrink-0">
            <Link
              to="/register?role=hosteladmin"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-indigo-900 font-bold text-sm hover:bg-indigo-50 transition-colors shadow-lg"
            >
              <span>Register as Hostel Admin</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
};
