import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { hostelApi } from '../services/api';
import { Hostel } from '../types';
import { HostelCard } from '../components/HostelCard';
import { Search, Filter, RotateCcw, Building2, SlidersHorizontal, MapPin, Map as MapIcon, List } from 'lucide-react';
import { Input, Select, Slider, Checkbox, Button, Spin, Empty, Pagination } from 'antd';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { useHostelCities } from '../hooks/useHostelCities';
import { useWishlist } from '../hooks/useWishlist';
import { HostelMap } from '../components/HostelMap';

const MIN_MONTHLY_PRICE = 3000;
const MAX_MONTHLY_PRICE = 25000;

export const HostelsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const cityOptions = useHostelCities();
  const { savedIds, busyIds, toggleWishlist } = useWishlist();

  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const limit = 9;

  // Filter states
  const [search, setSearch] = useState<string>(searchParams.get('search') || '');
  const [city, setCity] = useState<string>(searchParams.get('city') || 'all');
  const [genderType, setGenderType] = useState<string>(searchParams.get('genderType') || 'all');
  const [priceRange, setPriceRange] = useState<[number, number]>([
    MIN_MONTHLY_PRICE,
    MAX_MONTHLY_PRICE,
  ]);
  const [appliedPriceRange, setAppliedPriceRange] = useState<[number, number]>([
    MIN_MONTHLY_PRICE,
    MAX_MONTHLY_PRICE,
  ]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('createdAt');

  const availableAmenities = [
    'WiFi',
    'Air Conditioning',
    'Nutritious Buffet Meals',
    '24/7 CCTV & Security Guard',
    'Power Backup & Inverter',
    'Daily Housekeeping',
    'Biometric Keyless Access',
    'Gym & Fitness Zone',
  ];

  const fetchHostels = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const params: any = {
        page,
        limit,
        sortBy,
      };

      if (search.trim()) params.search = search.trim();
      if (city !== 'all') params.city = city;
      if (genderType !== 'all') params.genderType = genderType;
      if (appliedPriceRange[0] > MIN_MONTHLY_PRICE) {
        params.minPrice = appliedPriceRange[0];
      }
      if (appliedPriceRange[1] < MAX_MONTHLY_PRICE) {
        params.maxPrice = appliedPriceRange[1];
      }
      if (selectedAmenities.length > 0) params.amenities = selectedAmenities.join(',');

      const res = await hostelApi.getAll(params);
      if (res.data.success) {
        setHostels(res.data.hostels);
        setTotal(res.data.total);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostels();
  }, [page, city, genderType, sortBy, selectedAmenities, appliedPriceRange]);

  useLiveRefresh(() => fetchHostels(true), 30000);

  const handleApplySearch = () => {
    setPage(1);
    fetchHostels();
  };

  const handleResetFilters = () => {
    setSearch('');
    setCity('all');
    setGenderType('all');
    setPriceRange([MIN_MONTHLY_PRICE, MAX_MONTHLY_PRICE]);
    setAppliedPriceRange([MIN_MONTHLY_PRICE, MAX_MONTHLY_PRICE]);
    setSelectedAmenities([]);
    setSortBy('createdAt');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Page Title & Breadcrumb */}
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Explore Residences
        </span>
        <h1 className="text-3xl font-black text-slate-900 mt-1">
          Available Student Hostels & PGs
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Showing {total} verified student accommodation properties with direct booking
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Filters Sidebar */}
        <div className="lg:col-span-1 space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-slate-900 text-sm">Filters</h3>
            </div>
            <button
              onClick={handleResetFilters}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          {/* Search by name/area */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Search Keywords
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="Name or landmark..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onPressEnter={handleApplySearch}
                className="rounded-xl"
              />
              <Button
                type="primary"
                onClick={handleApplySearch}
                className="rounded-xl bg-indigo-600"
              >
                Go
              </Button>
            </div>
          </div>

          {/* City selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Location City
            </label>
            <Select
              value={city}
              onChange={(val) => {
                setCity(val);
                setPage(1);
              }}
              className="w-full"
              options={cityOptions}
            />
          </div>

          {/* Gender Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Gender Category
            </label>
            <Select
              value={genderType}
              onChange={(val) => {
                setGenderType(val);
                setPage(1);
              }}
              className="w-full"
              options={[
                { value: 'all', label: 'All (Any)' },
                { value: 'boys', label: 'Boys Only' },
                { value: 'girls', label: 'Girls Only' },
                { value: 'coed', label: 'Co-ed Living' },
              ]}
            />
          </div>

          {/* Monthly Budget Range */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Monthly Rent (₹)
              </label>
              <span className="text-xs font-semibold text-indigo-600">
                ₹{priceRange[0]} - ₹{priceRange[1]}
              </span>
            </div>
            <Slider
              range
              min={MIN_MONTHLY_PRICE}
              max={MAX_MONTHLY_PRICE}
              step={500}
              value={priceRange}
              onChange={(val) => setPriceRange(val as [number, number])}
              onAfterChange={(value) => {
                const nextRange = value as [number, number];
                setPriceRange(nextRange);
                setAppliedPriceRange(nextRange);
                setPage(1);
              }}
            />
          </div>

          {/* Amenities Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
              Popular Amenities
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {availableAmenities.map((amenity) => (
                <div key={amenity} className="flex items-center">
                  <Checkbox
                    checked={selectedAmenities.includes(amenity)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedAmenities([...selectedAmenities, amenity]);
                      } else {
                        setSelectedAmenities(selectedAmenities.filter((a) => a !== amenity));
                      }
                      setPage(1);
                    }}
                  >
                    <span className="text-xs text-slate-600 font-medium">{amenity}</span>
                  </Checkbox>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Hostels Grid & Sorting */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Top Sort & Count Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-800">{hostels.length}</span> of{' '}
              <span className="font-bold text-slate-800">{total}</span> hostels
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1">
                <Button
                  size="small"
                  type={viewMode === 'list' ? 'primary' : 'default'}
                  icon={<List className="h-3.5 w-3.5" />}
                  onClick={() => setViewMode('list')}
                  className={viewMode === 'list' ? 'rounded-lg bg-indigo-600' : 'rounded-lg'}
                >
                  List
                </Button>
                <Button
                  size="small"
                  type={viewMode === 'map' ? 'primary' : 'default'}
                  icon={<MapIcon className="h-3.5 w-3.5" />}
                  onClick={() => setViewMode('map')}
                  className={viewMode === 'map' ? 'rounded-lg bg-indigo-600' : 'rounded-lg'}
                >
                  Map
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Sort By:</span>
                <Select
                  value={sortBy}
                  onChange={setSortBy}
                  size="small"
                  className="w-44 font-medium"
                  options={[
                    { value: 'createdAt', label: 'Latest Added' },
                    { value: 'priceAsc', label: 'Price: Low to High' },
                    { value: 'priceDesc', label: 'Price: High to Low' },
                    { value: 'rating', label: 'Highest Rated' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Hostels List */}
          {loading ? (
            <div className="py-24 flex justify-center items-center">
              <Spin size="large" />
            </div>
          ) : hostels.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <Empty
                description="No hostels found matching your search filters"
                className="my-4"
              />
              <Button
                type="primary"
                onClick={handleResetFilters}
                className="rounded-xl bg-indigo-600 mt-2"
              >
                Clear All Filters
              </Button>
            </div>
          ) : (
            <>
              {viewMode === 'map' ? (
                <HostelMap hostels={hostels} className="h-[480px]" />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {hostels.map((hostel) => (
                    <HostelCard
                      key={hostel._id}
                      hostel={hostel}
                      isSaved={savedIds.has(hostel._id)}
                      isPending={busyIds.has(hostel._id)}
                      onToggleWishlist={toggleWishlist}
                    />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {total > limit && (
                <div className="pt-8 flex justify-center">
                  <Pagination
                    current={page}
                    total={total}
                    pageSize={limit}
                    onChange={(p) => setPage(p)}
                    showSizeChanger={false}
                  />
                </div>
              )}
            </>
          )}

        </div>

      </div>

    </div>
  );
};
