import { useState, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';

interface Props<T> {
  data: T[];
  // TanStack Table needs `any` here: columns with different value types can't share a stricter type.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  searchLabel: string;
  empty: string;
  toolbar?: ReactNode;
}

export default function DataTable<T>({
  data,
  columns,
  onEdit,
  onDelete,
  searchLabel,
  empty,
  toolbar,
}: Props<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  const rows = table.getRowModel().rows;
  return (
    <div className="panel">
      <div style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'center' }}>
        <input
          className="input search"
          placeholder={searchLabel}
          aria-label={searchLabel}
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
        />
        {toolbar}
      </div>
      <table className="dt">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => (
                <th
                  key={h.id}
                  onClick={h.column.getToggleSortingHandler()}
                  aria-sort={
                    h.column.getIsSorted() === 'asc'
                      ? 'ascending'
                      : h.column.getIsSorted() === 'desc'
                        ? 'descending'
                        : 'none'
                  }
                >
                  {flexRender(h.column.columnDef.header, h.getContext())}
                  {{ asc: ' ↑', desc: ' ↓' }[h.column.getIsSorted() as string] ?? ''}
                </th>
              ))}
              <th />
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {r.getVisibleCells().map((c) => (
                <td
                  key={c.id}
                  className={
                    (c.column.columnDef.meta as { num?: boolean } | undefined)?.num ? 'num' : ''
                  }
                >
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
              <td>
                <div className="rowact">
                  <button className="btn ghost small" onClick={() => onEdit(r.original)}>
                    Edit
                  </button>
                  <button className="btn ghost small" onClick={() => onDelete(r.original)}>
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div className="empty">{globalFilter ? 'Nothing matches that search.' : empty}</div>
      )}
    </div>
  );
}
