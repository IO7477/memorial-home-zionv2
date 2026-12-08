import {
  useTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { staffTableFeatures, type StaffTableFeatures } from './dataTableConfig'

interface DataTableProps<TData extends RowData> {
  data: TData[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ReadonlyArray<ColumnDef<StaffTableFeatures, TData, any>>
  isLoading?: boolean
  searchPlaceholder?: string
  filterSlot?: ReactNode
  emptyMessage?: string
  filteredEmptyMessage?: string
  hasExternalFilters?: boolean
  onClearFilters?: () => void
  pageSize?: number
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  isLoading = false,
  searchPlaceholder = 'Search records…',
  filterSlot,
  emptyMessage = 'No records found.',
  filteredEmptyMessage = 'No records match your current search or filters.',
  hasExternalFilters = false,
  onClearFilters,
  pageSize = 8,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })

  const table = useTable({
    features: staffTableFeatures,
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: (updater) => {
      setGlobalFilter(updater)
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
    onPaginationChange: setPagination,
  })

  const filteredRowCount = table.getFilteredRowModel().rows.length
  const pageRows = table.getRowModel().rows
  const pageCount = Math.max(1, table.getPageCount())
  const currentPageIndex = table.state.pagination.pageIndex
  const currentPageSize = table.state.pagination.pageSize
  const startItem = filteredRowCount === 0 ? 0 : currentPageIndex * currentPageSize + 1
  const endItem = Math.min(filteredRowCount, (currentPageIndex + 1) * currentPageSize)

  const hasActiveSearchOrFilter = globalFilter.trim().length > 0 || hasExternalFilters

  function handleClearAll() {
    setGlobalFilter('')
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    onClearFilters?.()
  }

  return (
    <div
      className="rounded-xl border shadow-xs overflow-hidden"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b p-3.5"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--color-ink-secondary)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value)
              setPagination((prev) => ({ ...prev, pageIndex: 0 }))
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full rounded-lg border py-1.5 pl-9 pr-8 text-xs sm:text-sm outline-none"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          />
          {globalFilter && (
            <button
              type="button"
              onClick={() => {
                setGlobalFilter('')
                setPagination((prev) => ({ ...prev, pageIndex: 0 }))
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 cursor-pointer"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sortDir = header.column.getIsSorted()

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap"
                      style={{ color: 'var(--color-ink-secondary)' }}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider hover:opacity-80 cursor-pointer"
                        >
                          <table.FlexRender header={header} />
                          {sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          ) : sortDir === 'desc' ? (
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-45" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
            {isLoading ? (
              [1, 2, 3, 4, 5].map((rowIdx) => (
                <tr key={rowIdx}>
                  {columns.map((_, colIdx) => (
                    <td key={colIdx} className="px-3.5 py-3">
                      <div className="h-4 w-full max-w-[140px] animate-pulse rounded bg-slate-200" />
                    </td>
                  ))}
                </tr>
              ))
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center">
                  <p className="text-sm font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                    {data.length === 0 ? emptyMessage : filteredEmptyMessage}
                  </p>
                  {data.length > 0 && hasActiveSearchOrFilter && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="mt-3 inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--color-surface-subtle)',
                        borderColor: 'var(--color-border-subtle)',
                        color: 'var(--color-brand-primary)',
                      }}
                    >
                      <span>Clear Filters</span>
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-[#F8FAF9]"
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-3.5 py-2.5 align-middle"
                      style={{ color: 'var(--color-ink-primary)' }}
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!isLoading && filteredRowCount > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2.5 text-xs"
          style={{
            borderColor: 'var(--color-border-subtle)',
            backgroundColor: 'var(--color-surface-canvas)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          <span className="tabular-nums">
            Showing {startItem}–{endItem} of {filteredRowCount}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-45"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-primary)',
              }}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>

            <span className="px-2 tabular-nums">
              Page {currentPageIndex + 1} of {pageCount}
            </span>

            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-45"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-primary)',
              }}
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
