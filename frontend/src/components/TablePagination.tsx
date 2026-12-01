import React from 'react';
import { Pagination } from 'antd';

export const TABLE_PAGE_SIZE = 8;

interface TablePaginationProps {
  currentPage: number;
  total: number;
  itemLabel: string;
  onChange: (page: number) => void;
}

export const TablePagination: React.FC<TablePaginationProps> = ({
  currentPage,
  total,
  itemLabel,
  onChange,
}) => {
  if (total <= TABLE_PAGE_SIZE) return null;

  const firstItem = (currentPage - 1) * TABLE_PAGE_SIZE + 1;
  const lastItem = Math.min(currentPage * TABLE_PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-center text-xs font-medium text-slate-500 sm:text-left">
        Showing {firstItem}–{lastItem} of {total} {itemLabel}
      </span>
      <Pagination
        current={currentPage}
        pageSize={TABLE_PAGE_SIZE}
        total={total}
        onChange={onChange}
        responsive
        showSizeChanger={false}
        showLessItems
        size="small"
      />
    </div>
  );
};
