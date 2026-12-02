import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Empty, Input, Popconfirm } from 'antd';
import { ExternalLink, Search, Trash2 } from 'lucide-react';
import { Hostel } from '../../types';
import { getHostelStatusTag } from '../../utils/statusTags';
import { TABLE_PAGE_SIZE, TablePagination } from '../TablePagination';

interface HostelsTabProps {
  hostels: Hostel[];
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  onHostelStatusChange: (hostelId: string, status: string) => void;
  onDeleteHostel: (hostelId: string) => void;
}

const statusFilters = ['all', 'approved', 'pending', 'rejected'];

export const HostelsTab: React.FC<HostelsTabProps> = ({
  hostels,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  page,
  onPageChange,
  onHostelStatusChange,
  onDeleteHostel,
}) => (
  <div className="space-y-4 pt-2">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <Input
        prefix={<Search className="w-4 h-4 text-slate-400" />}
        placeholder="Search hostel name, city, or state..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        allowClear
        className="sm:max-w-xs rounded-xl"
      />
      <div className="flex flex-wrap items-center gap-1.5">
        {statusFilters.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => onStatusFilterChange(status)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
              statusFilter === status
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {status}
          </button>
        ))}
      </div>
    </div>

    {hostels.length === 0 ? (
      <Empty description="No hostels match your search" className="py-12" />
    ) : (
      <>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="responsive-data-table w-full min-w-[1100px] table-fixed text-left text-sm">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="w-[24%] py-3 px-3">Hostel</th>
                <th className="w-[16%] py-3 px-3">Location</th>
                <th className="w-[11%] py-3 px-3">Category</th>
                <th className="w-[12%] py-3 px-3">Status</th>
                <th className="w-[12%] py-3 px-3">Starting Price</th>
                <th className="w-[9%] py-3 px-3">Rating</th>
                <th className="w-[16%] py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hostels
                .slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE)
                .map((hostel) => {
                  const thumbnail =
                    hostel.images?.[0] ||
                    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=300&q=60';

                  return (
                    <tr
                      key={hostel._id}
                      className="align-middle transition-colors hover:bg-indigo-50/40"
                    >
                      <td data-label="Hostel" className="py-3.5 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={thumbnail}
                            alt={hostel.name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{hostel.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {typeof hostel.adminId === 'object' ? hostel.adminId.name : 'Admin'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Location" className="py-3.5 px-3 text-slate-600 text-xs">
                        {hostel.city}, {hostel.state}
                      </td>
                      <td
                        data-label="Category"
                        className="py-3.5 px-3 capitalize text-xs font-semibold text-slate-700"
                      >
                        {hostel.genderType}
                      </td>
                      <td data-label="Status" className="py-3.5 px-3">
                        {getHostelStatusTag(hostel.status)}
                      </td>
                      <td data-label="Starting Price" className="py-3.5 px-3 font-bold text-slate-900">
                        ₹{hostel.startingPrice.toLocaleString()}/mo
                      </td>
                      <td data-label="Rating" className="py-3.5 px-3 text-xs font-semibold">
                        ⭐ {hostel.rating > 0 ? hostel.rating.toFixed(1) : 'New'}
                      </td>
                      <td
                        data-label="Actions"
                        className="py-3.5 px-3 text-right space-x-1.5 whitespace-nowrap"
                      >
                        <Link to={`/hostels/${hostel._id}`}>
                          <Button
                            size="small"
                            icon={<ExternalLink className="w-3.5 h-3.5" />}
                            className="rounded-lg"
                          />
                        </Link>
                        {hostel.status !== 'approved' && (
                          <Button
                            size="small"
                            type="primary"
                            onClick={() => onHostelStatusChange(hostel._id, 'approved')}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold"
                          >
                            Approve
                          </Button>
                        )}
                        <Popconfirm
                          title="Delete this hostel?"
                          description="This will remove the hostel and all its rooms permanently."
                          onConfirm={() => onDeleteHostel(hostel._id)}
                          okText="Delete"
                          cancelText="Cancel"
                          okButtonProps={{ danger: true }}
                        >
                          <Button
                            size="small"
                            danger
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                            className="rounded-lg"
                          />
                        </Popconfirm>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <TablePagination
          currentPage={page}
          total={hostels.length}
          itemLabel="hostels"
          onChange={onPageChange}
        />
      </>
    )}
  </div>
);
