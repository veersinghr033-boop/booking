import React from 'react';
import { Avatar, Button, Empty, Input, Popconfirm, Tag } from 'antd';
import { Edit, Search, Trash2 } from 'lucide-react';
import { User } from '../../types';
import { TABLE_PAGE_SIZE, TablePagination } from '../TablePagination';

interface UsersTabProps {
  users: User[];
  search: string;
  onSearchChange: (value: string) => void;
  roleFilter: string;
  onRoleFilterChange: (role: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  onEditUser: (user: User) => void;
  onToggleUser: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
}

const roleFilters = [
  { id: 'all', label: 'All Roles' },
  { id: 'student', label: 'Students' },
  { id: 'hosteladmin', label: 'Hostel Admins' },
  { id: 'superadmin', label: 'Super Admins' },
];

export const UsersTab: React.FC<UsersTabProps> = ({
  users,
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  page,
  onPageChange,
  onEditUser,
  onToggleUser,
  onDeleteUser,
}) => (
  <div className="space-y-4 pt-2">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <Input
        prefix={<Search className="w-4 h-4 text-slate-400" />}
        placeholder="Search by name, email, or phone..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        allowClear
        className="sm:max-w-xs rounded-xl"
      />
      <div className="flex flex-wrap items-center gap-1.5">
        {roleFilters.map((role) => (
          <button
            key={role.id}
            type="button"
            onClick={() => onRoleFilterChange(role.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              roleFilter === role.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {role.label}
          </button>
        ))}
      </div>
    </div>

    {users.length === 0 ? (
      <Empty description="No users match your filter" className="py-12" />
    ) : (
      <>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="responsive-data-table w-full min-w-[1100px] table-fixed text-left text-sm">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <th className="w-[21%] py-3 px-3">User</th>
                <th className="w-[23%] py-3 px-3">Email</th>
                <th className="w-[14%] py-3 px-3">Role</th>
                <th className="w-[13%] py-3 px-3">Phone</th>
                <th className="w-[12%] py-3 px-3">Status</th>
                <th className="w-[17%] py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users
                .slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE)
                .map((user) => (
                  <tr
                    key={user._id}
                    className="align-middle transition-colors hover:bg-indigo-50/40"
                  >
                    <td data-label="User" className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          src={user.avatar}
                          size={32}
                          className="bg-indigo-100 text-indigo-700 font-bold shrink-0"
                        >
                          {user.name?.charAt(0)}
                        </Avatar>
                        <span className="font-bold text-slate-900 truncate">{user.name}</span>
                      </div>
                    </td>
                    <td data-label="Email" className="py-3.5 px-3 text-slate-600 text-xs truncate">
                      {user.email}
                    </td>
                    <td data-label="Role" className="py-3.5 px-3">
                      <Tag
                        color={
                          user.role === 'superadmin'
                            ? 'gold'
                            : user.role === 'hosteladmin'
                            ? 'cyan'
                            : 'blue'
                        }
                        className="font-bold m-0"
                      >
                        {user.role.toUpperCase()}
                      </Tag>
                    </td>
                    <td data-label="Phone" className="py-3.5 px-3 text-slate-600 text-xs">
                      {user.phone || 'N/A'}
                    </td>
                    <td data-label="Status" className="py-3.5 px-3">
                      <Tag color={user.isActive ? 'green' : 'red'} className="font-bold m-0">
                        {user.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                      </Tag>
                    </td>
                    <td
                      data-label="Actions"
                      className="py-3.5 px-3 text-right space-x-1.5 whitespace-nowrap"
                    >
                      <Button
                        size="small"
                        icon={<Edit className="w-3.5 h-3.5" />}
                        onClick={() => onEditUser(user)}
                        className="rounded-lg"
                      />
                      {user.role !== 'superadmin' && (
                        <>
                          <Button
                            size="small"
                            onClick={() => onToggleUser(user._id)}
                            className="rounded-lg text-xs"
                          >
                            {user.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Popconfirm
                            title="Delete user?"
                            onConfirm={() => onDeleteUser(user._id)}
                            okButtonProps={{ danger: true }}
                          >
                            <Button
                              size="small"
                              danger
                              icon={<Trash2 className="w-3.5 h-3.5" />}
                              className="rounded-lg"
                            />
                          </Popconfirm>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TablePagination
          currentPage={page}
          total={users.length}
          itemLabel="users"
          onChange={onPageChange}
        />
      </>
    )}
  </div>
);
