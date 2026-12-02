import React from 'react';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  iconClassName?: string;
  valueClassName?: string;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  icon,
  label,
  value,
  subtitle,
  iconClassName = 'bg-indigo-50 text-indigo-600',
  valueClassName = 'text-slate-800',
  className = '',
}) => {
  return (
    <div
      className={`bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-indigo-200/80 transition-all min-w-0 ${className}`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <div
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-bold shrink-0 ${iconClassName}`}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[11px] sm:text-xs text-slate-500 block font-semibold leading-tight truncate">
            {label}
          </span>
          <span
            className={`text-base sm:text-xl font-black block leading-tight mt-0.5 truncate ${valueClassName}`}
          >
            {value}
          </span>
          {subtitle && (
            <span className="text-[10px] sm:text-[11px] text-slate-400 block mt-0.5 truncate font-medium">
              {subtitle}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
