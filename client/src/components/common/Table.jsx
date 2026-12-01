import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

export const Table = ({
  columns = [],
  data = [],
  isLoading = false,
  emptyMessage = 'No records found',
  sortBy,
  sortOrder,
  onSort,
  className = ''
}) => {
  return (
    <div className={`overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm ${className}`}>
      <table className="w-full text-left text-sm text-slate-600">
        <thead className="bg-slate-50/80 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200/80">
          <tr>
            {columns.map((col, idx) => {
              const isSortable = col.sortable && Boolean(onSort);
              const isCurrentSort = sortBy === col.accessor;

              return (
                <th
                  key={col.accessor || idx}
                  scope="col"
                  className={`px-4 py-3.5 whitespace-nowrap ${isSortable ? 'cursor-pointer select-none hover:text-slate-900 transition-colors' : ''} ${col.headerClassName || ''}`}
                  onClick={() => isSortable && onSort(col.accessor)}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.header}</span>
                    {isSortable && (
                      <span className="text-slate-400">
                        {isCurrentSort ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-brand-600" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-brand-600" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-40 hover:opacity-100" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-normal">
          {isLoading ? (
            // Skeleton Loader
            Array.from({ length: 5 }).map((_, rIdx) => (
              <tr key={rIdx} className="animate-pulse">
                {columns.map((_, cIdx) => (
                  <td key={cIdx} className="px-6 py-4">
                    <div className="h-4 bg-slate-200/70 rounded-md w-3/4"></div>
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-6 py-12 text-center text-slate-400"
              >
                <div className="flex flex-col items-center justify-center gap-2">
                  <p className="text-sm font-medium">{emptyMessage}</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={row._id || rowIdx}
                className="hover:bg-slate-50/60 transition-colors"
              >
                {columns.map((col, colIdx) => (
                  <td
                    key={col.accessor || colIdx}
                    className={`px-4 py-3.5 whitespace-nowrap ${col.className || ''}`}
                  >
                    {col.render
                      ? col.render(row, rowIdx)
                      : row[col.accessor] !== undefined && row[col.accessor] !== null
                      ? row[col.accessor]
                      : '-'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
