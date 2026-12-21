import {
  useTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { staffTableFeatures, type StaffTableFeatures } from './dataTableConfig'
import { Button } from './ui/Button'
import { DataState } from './ui/DataState'
import { SearchField } from './ui/SearchField'

interface DataTableProps<TData extends RowData> {
  data: TData[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ReadonlyArray<ColumnDef<StaffTableFeatures, TData, any>>
  isLoading?: boolean
  searchPlaceholder?: string
  filterSlot?: ReactNode
  emptyMessage?: string
  emptyDescription?: string
  filteredEmptyMessage?: string
  filteredEmptyDescription?: string
  hasExternalFilters?: boolean
  onClearFilters?: () => void
  pageSize?: number
  rowHeight?: 'compact' | 'comfortable'
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  isLoading = false,
  searchPlaceholder = 'Search records…',
  filterSlot,
  emptyMessage = 'No records yet',
  emptyDescription = 'New entries will appear here once they are added.',
  filteredEmptyMessage = 'No records match these filters',
  filteredEmptyDescription = 'Try a different search or filter, or clear your current filters.',
  hasExternalFilters = false,
  onClearFilters,
  pageSize = 8,
  rowHeight = 'compact',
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
  const bodyRowClass = rowHeight === 'comfortable' ? 'h-[60px]' : 'h-[52px]'

  function handleClearAll() {
    setGlobalFilter('')
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    onClearFilters?.()
  }

  return (
    <div
      className="rounded-[var(--radius-xl)] border overflow-hidden"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >
        <SearchField
          value={globalFilter}
          onChange={(e) => {
            setGlobalFilter(e.target.value)
            setPagination((prev) => ({ ...prev, pageIndex: 0 }))
          }}
          onClear={() => {
            setGlobalFilter('')
            setPagination((prev) => ({ ...prev, pageIndex: 0 }))
          }}
          placeholder={searchPlaceholder}
          containerClassName="flex-1 min-w-[220px] max-w-sm"
        />

        {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="h-9 border-b"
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
                      className="px-4 text-overline whitespace-nowrap"
                      style={{ color: 'var(--color-ink-secondary)' }}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 text-overline hover:opacity-80 cursor-pointer"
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
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <DataState kind="loading" rows={5} />
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  {data.length === 0 ? (
                    <DataState
                      kind="empty"
                      title={emptyMessage}
                      description={emptyDescription}
                    />
                  ) : (
                    <DataState
                      kind="no-results"
                      title={filteredEmptyMessage}
                      description={filteredEmptyDescription}
                      actionLabel={hasActiveSearchOrFilter ? 'Clear filters' : undefined}
                      onAction={hasActiveSearchOrFilter ? handleClearAll : undefined}
                    />
                  )}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.id}
                  className={`${bodyRowClass} transition-colors hover:bg-[var(--color-surface-hover)]`}
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-4 py-2 align-middle text-body-s"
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

      {/* Pagination Footer (56px, matching Figma 104:210) */}
      {!isLoading && filteredRowCount > 0 && (
        <div
          className="flex h-14 flex-wrap items-center justify-between gap-2 border-t px-4 text-caption"
          style={{
            borderColor: 'var(--color-border-subtle)',
            backgroundColor: 'var(--color-surface-canvas)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          <span className="tabular-nums">
            Showing {startItem}–{endItem} of {filteredRowCount}
          </span>

          <div className="flex items-center gap-2">
            <Button
              kind="secondary"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
              leftIcon={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Prev
            </Button>

            <span className="px-2 tabular-nums">
              Page {currentPageIndex + 1} of {pageCount}
            </span>

            <Button
              kind="secondary"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              rightIcon={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
