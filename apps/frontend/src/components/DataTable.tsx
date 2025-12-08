import React from 'react';

export interface TableColumn<T> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  width?: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

interface DataTableProps<T extends { id: string }> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
  className?: string;
  title?: string;
  emptyMessage?: string;
}

export const DataTable = React.forwardRef<HTMLDivElement, DataTableProps<any>>(
  ({
    columns,
    data,
    loading = false,
    onRowClick,
    className = '',
    title,
    emptyMessage = 'No data available',
  }, ref) => {
    const [sortConfig, setSortConfig] = React.useState<{
      key: string;
      direction: 'asc' | 'desc';
    } | null>(null);

    const getCellValue = (row: any, column: TableColumn<any>) => {
      if (typeof column.accessor === 'function') {
        return column.accessor(row);
      }
      return row[column.accessor];
    };

    if (loading) {
      return (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    return (
      <div ref={ref} className={`bg-white rounded-lg shadow overflow-hidden ${className}`}>
        {title && (
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {columns.map((column, index) => (
                  <th
                    key={index}
                    className={`px-6 py-3 text-left text-gray-700 font-semibold ${
                      column.sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                    } ${column.className || ''}`}
                    onClick={() => {
                      if (column.sortable) {
                        setSortConfig(
                          sortConfig?.key === column.header
                            ? {
                              key: column.header,
                              direction: sortConfig.direction === 'asc' ? 'desc' : 'asc',
                            }
                            : { key: column.header, direction: 'asc' }
                        );
                      }
                    }}
                  >
                    <div className="flex items-center">
                      {column.header}
                      {column.sortable && (
                        <span className="ml-1">
                          {sortConfig?.key === column.header
                            ? sortConfig.direction === 'asc'
                              ? '↑'
                              : '↓'
                            : '⇅'}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-6 py-4 text-center text-gray-500">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                data.map((row) => (
                  <tr
                    key={row.id}
                    className={`hover:bg-gray-50 transition ${onRowClick ? 'cursor-pointer' : ''}`}
                    onClick={() => onRowClick?.(row)}
                  >
                    {columns.map((column, index) => (
                      <td key={index} className={`px-6 py-4 ${column.className || ''}`}>
                        {column.render
                          ? column.render(getCellValue(row, column), row)
                          : getCellValue(row, column)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
);

DataTable.displayName = 'DataTable';

export default DataTable;
